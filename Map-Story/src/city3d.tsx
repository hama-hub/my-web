import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 국토교통부 GIS건물통합정보(브이월드) 건물 윤곽 + 높이로 만든 3D 도시.
// public/buildings.json: 경로 주변 건물만 뽑아 원점 기준 미터 좌표(동쪽 x, 북쪽 y)로 바꾼 파일.
// 좌표 원점·축척은 buildings.json을 만들 때 쓴 값과 같아야 한다.
export const ORIGIN = {lat: 37.5096, lng: 127.0202};
const KX = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);
const KY = 110540;

// 위도·경도 → three.js 장면 좌표(x 동쪽, z 남쪽, y 위)
export const toLocal = (lat: number, lng: number, h = 0) => new THREE.Vector3((lng - ORIGIN.lng) * KX, h, -(lat - ORIGIN.lat) * KY);

export type CityView = {t: {lat: number; lng: number}; range: number; heading: number; pitch: number};

export const makeCityCamera = (width: number, height: number) => new THREE.PerspectiveCamera(45, width / height, 5, 60000);

// 목표 지점을 range(m) 떨어진 곳에서 heading(북쪽에서 시계 방향) 방향으로, pitch만큼 내려다본다
export const applyCityView = (camera: THREE.PerspectiveCamera, v: CityView) => {
	const pr = (v.pitch * Math.PI) / 180;
	const hr = (v.heading * Math.PI) / 180;
	const target = toLocal(v.t.lat, v.t.lng, 0);
	const horiz = v.range * Math.cos(pr);
	camera.position.set(target.x - Math.sin(hr) * horiz, v.range * Math.sin(pr), target.z + Math.cos(hr) * horiz);
	camera.up.set(0, 1, 0);
	camera.lookAt(target);
	camera.updateMatrixWorld(true);
	camera.updateProjectionMatrix();
};

const _p = new THREE.Vector3();
export const projectCity = (camera: THREE.PerspectiveCamera, lat: number, lng: number, h: number, width: number, height: number) => {
	_p.copy(toLocal(lat, lng, h)).project(camera);
	if (_p.z > 1 || _p.z < -1) return null;
	return {x: (_p.x * 0.5 + 0.5) * width, y: (-_p.y * 0.5 + 0.5) * height};
};

type Data = {buildings: [number, number[][]][]; encoding?: string};

// 용량을 줄이려고 정수 미터 + '앞 점과의 차이'로 저장한 좌표를 원래 좌표로 되돌린다
const decode = (data: Data) => {
	if (data.encoding !== 'int-m-delta') return data;
	for (const b of data.buildings) {
		b[1] = b[1].map((r) => {
			const o = r.slice();
			for (let i = 2; i < o.length; i++) o[i] += o[i - 2];
			return o;
		});
	}
	return data;
};

// 높이에 따라 색을 조금씩 다르게(낮은 건물은 따뜻한 회색, 높은 건물은 푸른 유리빛)
const colorFor = (h: number, c: THREE.Color) => {
	const t = Math.min(1, h / 120);
	return c.setRGB(0.86 - 0.22 * t, 0.85 - 0.12 * t, 0.83 + 0.04 * t);
};

const buildCity = (data: Data) => {
	const geos: THREE.BufferGeometry[] = [];
	const col = new THREE.Color();
	for (const [h, rings] of data.buildings) {
		const outer = rings[0];
		if (!outer || outer.length < 6) continue;
		const shape = new THREE.Shape();
		for (let i = 0; i < outer.length; i += 2) {
			if (i === 0) shape.moveTo(outer[i], outer[i + 1]);
			else shape.lineTo(outer[i], outer[i + 1]);
		}
		for (const hole of rings.slice(1)) {
			if (hole.length < 6) continue;
			const p = new THREE.Path();
			for (let i = 0; i < hole.length; i += 2) {
				if (i === 0) p.moveTo(hole[i], hole[i + 1]);
				else p.lineTo(hole[i], hole[i + 1]);
			}
			shape.holes.push(p);
		}
		const g = new THREE.ExtrudeGeometry(shape, {depth: h, bevelEnabled: false});
		// 도형 좌표(x 동, y 북, z 위) → 장면 좌표(x 동, y 위, z 남)
		g.rotateX(-Math.PI / 2);
		const n = g.attributes.position.count;
		const colors = new Float32Array(n * 3);
		colorFor(h, col);
		for (let i = 0; i < n; i++) {
			// 아래쪽은 조금 어둡게: 땅에 붙은 느낌
			const y = g.attributes.position.getY(i);
			const k = 0.82 + 0.18 * Math.min(1, y / Math.max(8, h));
			colors[i * 3] = col.r * k;
			colors[i * 3 + 1] = col.g * k;
			colors[i * 3 + 2] = col.b * k;
		}
		g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
		g.deleteAttribute('uv');
		geos.push(g);
	}
	const merged = mergeGeometries(geos, false);
	geos.forEach((g) => g.dispose());
	return merged;
};

type Ctx = {renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera};

export const City3D: React.FC<{view: CityView}> = ({view}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const ctxRef = useRef<Ctx | null>(null);
	const [ready, setReady] = useState(false);
	const [handle] = useState(() => delayRender('건물 모형 만드는 중', {timeoutInMilliseconds: 120000}));

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		let cancelled = false;
		const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, preserveDrawingBuffer: true});
		renderer.setPixelRatio(1);
		renderer.setSize(width, height, false);
		renderer.setClearColor(0x000000, 0);
		const scene = new THREE.Scene();
		scene.fog = new THREE.Fog(0xcfe0f3, 2500, 9000);
		scene.add(new THREE.HemisphereLight(0xffffff, 0x8d8a80, 1.6));
		const sun = new THREE.DirectionalLight(0xfff3df, 2.2);
		sun.position.set(-1500, 2600, 1200);
		scene.add(sun);
		const ground = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.MeshLambertMaterial({color: 0xe4e6df}));
		ground.rotation.x = -Math.PI / 2;
		ground.position.y = -0.5;
		scene.add(ground);
		const camera = makeCityCamera(width, height);
		ctxRef.current = {renderer, scene, camera};

		fetch(staticFile('buildings.json'))
			.then((r) => r.json())
			.then((data: Data) => {
				if (cancelled) return;
				const geo = buildCity(decode(data));
				const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors: true}));
				scene.add(mesh);
				setReady(true);
			})
			.catch((e) => {
				console.error(e);
				setReady(true);
			})
			.finally(() => continueRender(handle));
		return () => {
			cancelled = true;
			renderer.dispose();
			ctxRef.current = null;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useLayoutEffect(() => {
		const ctx = ctxRef.current;
		if (!ctx || !ready) return;
		applyCityView(ctx.camera, view);
		// 안개는 카메라 거리에 맞춘다: 높이 올라가도 도시가 보이고, 먼 지평선만 흐려진다
		const fog = ctx.scene.fog as THREE.Fog;
		fog.near = view.range * 1.1;
		fog.far = view.range * 3.2;
		ctx.renderer.render(ctx.scene, ctx.camera);
	}, [frame, ready, view.t.lat, view.t.lng, view.range, view.heading, view.pitch]);

	return <canvas ref={canvasRef} width={width} height={height} style={{position: 'absolute', inset: 0, width, height}} />;
};
