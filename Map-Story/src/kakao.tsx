import React, {useEffect, useRef, useState} from 'react';
import {continueRender, delayRender} from 'remotion';

// 카카오맵 JS SDK로 실제 지도를 깔고, 위도·경도를 지도 위 픽셀 좌표로 바꿔 준다.
// - 키: .env의 REMOTION_KAKAO_MAP_KEY
// - 카카오 개발자 사이트 > 내 애플리케이션 > 플랫폼 > Web에 Studio·렌더 주소가 등록돼 있어야 한다.

export type LatLng = {lat: number; lng: number};

declare global {
	interface Window {
		kakao?: any;
	}
}

let sdkPromise: Promise<any> | null = null;
const loadSdk = (key: string) => {
	if (window.kakao?.maps?.LatLng) return Promise.resolve(window.kakao);
	if (!sdkPromise) {
		sdkPromise = new Promise((resolve, reject) => {
			const s = document.createElement('script');
			s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${key}&autoload=false`;
			s.onload = () => {
				if (!window.kakao?.maps?.load) {
					reject(new Error('카카오맵 SDK를 불러오지 못했어요 (도메인 등록 확인)'));
					return;
				}
				window.kakao.maps.load(() => resolve(window.kakao));
			};
			s.onerror = () => reject(new Error('카카오맵 SDK를 불러오지 못했어요 (도메인 등록 확인)'));
			document.head.appendChild(s);
		}).catch((e) => {
			sdkPromise = null;
			throw e;
		});
	}
	return sdkPromise;
};

export type KakaoResult = {status: 'loading'} | {status: 'error'; message: string} | {status: 'ready'; points: {x: number; y: number}[]};

// 화면(레이어) 밖까지 넉넉히 그려 둔다: 3D로 기울였을 때 먼 쪽까지 지도가 이어지도록
export const OVERSCAN = 1; // 레이어 크기만큼 사방으로 더
export const DETAIL = 2; // 2배 해상도로 그리고 절반으로 줄여 확대해도 선명하게

export const KakaoMap: React.FC<{
	width: number;
	height: number;
	points: LatLng[]; // 좌표를 알고 싶은 지점들(경로 전체 포함)
	fit: LatLng[]; // 이 지점들이 화면 안에 들어오게 맞춘다
	onResult: (r: KakaoResult) => void;
}> = ({width, height, points, fit, onResult}) => {
	const ref = useRef<HTMLDivElement>(null);
	const [handle] = useState(() => delayRender('카카오맵 불러오는 중', {timeoutInMilliseconds: 60000}));
	const key = process.env.REMOTION_KAKAO_MAP_KEY;
	const sig = JSON.stringify([points, fit, width, height]);

	useEffect(() => {
		let done = false;
		const finish = (r: KakaoResult) => {
			if (done) return;
			done = true;
			onResult(r);
			// 다음 프레임에 좌표가 반영된 뒤 렌더를 이어 간다
			requestAnimationFrame(() => continueRender(handle));
		};
		if (!key) {
			finish({status: 'error', message: '.env에 REMOTION_KAKAO_MAP_KEY가 없어요'});
			return;
		}
		const timer = setTimeout(() => finish({status: 'error', message: '카카오맵 응답이 없어요 (도메인 등록 확인)'}), 25000);
		loadSdk(key)
			.then((kakao) => {
				const el = ref.current;
				if (!el) return;
				const ll = (p: LatLng) => new kakao.maps.LatLng(p.lat, p.lng);
				const map = new kakao.maps.Map(el, {center: ll(fit[0]), level: 5, draggable: false, scrollwheel: false, disableDoubleClick: true, keyboardShortcuts: false});
				const bounds = new kakao.maps.LatLngBounds();
				fit.forEach((p) => bounds.extend(ll(p)));
				// 가운데(실제 화면에 해당하는) 영역 안에 여백을 두고 맞춘다
				const padX = (OVERSCAN * width + width * 0.28) * DETAIL;
				const padY = (OVERSCAN * height + height * 0.2) * DETAIL;
				map.setBounds(bounds, padY, padX, padY, padX);
				kakao.maps.event.addListener(map, 'tilesloaded', () => {
					clearTimeout(timer);
					const proj = map.getProjection();
					const pts = points.map((p) => {
						const c = proj.containerPointFromCoords(ll(p));
						return {x: c.x / DETAIL - OVERSCAN * width, y: c.y / DETAIL - OVERSCAN * height};
					});
					finish({status: 'ready', points: pts});
				});
			})
			.catch((e) => {
				clearTimeout(timer);
				finish({status: 'error', message: e instanceof Error ? e.message : String(e)});
			});
		return () => clearTimeout(timer);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [sig]);

	return (
		<div
			ref={ref}
			style={{
				position: 'absolute',
				left: -OVERSCAN * width,
				top: -OVERSCAN * height,
				width: (1 + 2 * OVERSCAN) * width * DETAIL,
				height: (1 + 2 * OVERSCAN) * height * DETAIL,
				scale: 1 / DETAIL,
				transformOrigin: '0 0',
			}}
		/>
	);
};

