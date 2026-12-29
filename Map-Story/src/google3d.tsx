import React, {useEffect, useRef, useState} from 'react';
import {continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader.js';
import {TilesRenderer, WGS84_ELLIPSOID} from '3d-tiles-renderer';
import {CesiumIonAuthPlugin, GLTFExtensionsPlugin} from '3d-tiles-renderer/three/plugins';
import {GoogleCloudAuthPlugin} from '3d-tiles-renderer/core/plugins';

// three.js 예제(webgl_loader_3dtiles)와 같은 방식: 3d-tiles-renderer로 Google 실사 3D 타일을 불러온다.
// 키(.env, 둘 중 하나):
// - REMOTION_GOOGLE_MAPS_KEY   : Google Cloud "Map Tiles API" 키 → 직접 연결
// - REMOTION_CESIUM_ION_TOKEN  : Cesium ion 토큰(Asset 2275207 "Google Photorealistic 3D Tiles"를 내 계정에 추가)
// 렌더할 때는 프레임마다 화면에 필요한 타일이 다 불러와질 때까지 기다렸다가 찍는다.

export const googleKey = () => process.env.REMOTION_GOOGLE_MAPS_KEY || '';
export const ionToken = () => process.env.REMOTION_CESIUM_ION_TOKEN || '';
export const has3DKey = () => Boolean(googleKey() || ionToken());

const CAMERA_FRAME = 1; // 3d-tiles-renderer의 CAMERA_FRAME 값(+Y 위, -Z 앞)
const DEG = Math.PI / 180;

export type Pose = {lat: number; lng: number; height: number; heading: number; pitch: number}; // 각도는 도(°), pitch는 아래로 내려다보는 각

// 같은 자세 → 같은 카메라. 화면 위 핀 위치 계산(project)과 3D 렌더가 똑같은 카메라를 쓴다.
export const makeCamera = (width: number, height: number) => new THREE.PerspectiveCamera(45, width / height, 5, 4e7);

export const applyPose = (camera: THREE.PerspectiveCamera, pose: Pose) => {
	WGS84_ELLIPSOID.getObjectFrame(pose.lat * DEG, pose.lng * DEG, pose.height, pose.heading * DEG, -pose.pitch * DEG, 0, camera.matrix, CAMERA_FRAME as never);
	camera.matrix.decompose(camera.position, camera.quaternion, camera.scale);
	camera.updateMatrixWorld(true);
};

// 위도·경도·높이 → 화면 좌표(카메라 뒤쪽이면 null)
const _v = new THREE.Vector3();
export const projectGeo = (camera: THREE.PerspectiveCamera, lat: number, lng: number, h: number, width: number, height: number) => {
	WGS84_ELLIPSOID.getCartographicToPosition(lat * DEG, lng * DEG, h, _v);
	_v.applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
	const behind = _v.z > 1 || _v.z < -1;
	if (behind) return null;
	return {x: (_v.x * 0.5 + 0.5) * width, y: (-_v.y * 0.5 + 0.5) * height};
};

type Ctx = {renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; tiles: TilesRenderer};

export const Globe3D: React.FC<{pose: Pose; onAttribution?: (text: string) => void; onError?: (message: string) => void}> = ({
	pose,
	onAttribution,
	onError,
}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const ctxRef = useRef<Ctx | null>(null);
	const [error, setError] = useState<string | null>(null);

	// 한 번만: 렌더러·장면·타일 만들기
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, preserveDrawingBuffer: true});
		renderer.setPixelRatio(1);
		renderer.setSize(width, height, false);
		renderer.setClearColor(0x000000, 0);
		const scene = new THREE.Scene();
		const camera = makeCamera(width, height);

		const tiles = new TilesRenderer();
		if (googleKey()) {
			tiles.registerPlugin(new GoogleCloudAuthPlugin({apiToken: googleKey(), autoRefreshToken: true}));
		} else {
			tiles.registerPlugin(new CesiumIonAuthPlugin({apiToken: ionToken(), assetId: '2275207', autoRefreshToken: true}));
		}
		const draco = new DRACOLoader();
		draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
		tiles.registerPlugin(new GLTFExtensionsPlugin({dracoLoader: draco}));
		tiles.errorTarget = 12;
		tiles.setCamera(camera);
		tiles.setResolutionFromRenderer(camera, renderer);
		tiles.addEventListener('load-error', (e: {error?: Error}) => {
			const msg = e?.error?.message ?? '3D 타일을 불러오지 못했어요';
			setError(msg);
			onError?.(msg);
		});
		scene.add(tiles.group);
		ctxRef.current = {renderer, scene, camera, tiles};
		return () => {
			tiles.dispose();
			renderer.dispose();
			draco.dispose();
			ctxRef.current = null;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// 프레임마다: 카메라를 옮기고, 보이는 타일이 다 불러와질 때까지 기다린 뒤 그린다
	useEffect(() => {
		const ctx = ctxRef.current;
		if (!ctx) return;
		const handle = delayRender(`3D 타일 불러오는 중 (frame ${frame})`, {timeoutInMilliseconds: 120000});
		const {renderer, scene, camera, tiles} = ctx;
		applyPose(camera, pose);
		let stable = 0;
		let raf = 0;
		let finished = false;
		const started = performance.now();
		const finish = () => {
			if (finished) return;
			finished = true;
			renderer.render(scene, camera);
			if (onAttribution) {
				const text = tiles
					.getAttributions()
					.filter((a) => a.type === 'string')
					.map((a) => String(a.value))
					.join(' · ');
				onAttribution(text);
			}
			continueRender(handle);
		};
		const tick = () => {
			tiles.update();
			renderer.render(scene, camera);
			const s = (tiles as unknown as {stats: {queued: number; downloading: number; parsing: number}}).stats;
			const busy = s.queued + s.downloading + s.parsing > 0 || !tiles.root;
			stable = busy ? 0 : stable + 1;
			// 4번 연속 조용하면 다 불러온 것으로 본다. 너무 오래 걸리면(40초) 지금 상태로 찍는다.
			if (stable >= 4 || error || performance.now() - started > 40000) {
				finish();
				return;
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(raf);
			if (!finished) continueRender(handle);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [frame, pose.lat, pose.lng, pose.height, pose.heading, pose.pitch]);

	return <canvas ref={canvasRef} width={width} height={height} style={{position: 'absolute', inset: 0, width, height}} />;
};
