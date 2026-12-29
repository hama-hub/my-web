import React, {useMemo, useState} from 'react';
import {
	AbsoluteFill,
	Easing,
	Img,
	Sequence,
	interpolate,
	spring,
	staticFile,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import {evolvePath, getLength, getPointAtLength} from '@remotion/paths';
import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import {z} from 'zod';
import {KakaoMap, type KakaoResult} from './kakao';
import {Globe3D, applyPose, has3DKey, makeCamera, projectGeo, type Pose} from './google3d';
import {City3D, applyCityView, makeCityCamera, projectCity} from './city3d';

const {fontFamily} = loadFont('normal', {
	weights: ['700', '900'],
	subsets: ['korean', 'latin'],
	ignoreTooManyRequestsWarning: true,
});

const point = z.object({x: z.number(), y: z.number()});
const place = point.extend({label: z.string(), sub: z.string()});
const latlng = z.object({lat: z.number(), lng: z.number()});

export const mapStorySchema = z.object({
	mapSrc: z.string(),
	mapSize: z.object({width: z.number(), height: z.number()}),
	title: z.string(),
	start: place,
	waypoint: place,
	end: place,
	// Route vertices in original map pixels.
	route: z.array(point).min(2),
	zoom: z.number().min(1).max(3),
	outro: z.string(),
	mapCredit: z.string(),
	// 지도 종류: google3d = Google 실사 3D 타일(three.js 3d-tiles), kakao = 카카오 지도, image = mapSrc 이미지
	mode: z.enum(['gis3d', 'google3d', 'kakao', 'image']),
	// 실제 위치(google3d·kakao에서 위의 x·y 대신 쓴다). groundHeight: 땅 높이(타원체 기준 m)
	geo: z.object({
		start: latlng,
		waypoint: latlng,
		end: latlng,
		route: z.array(latlng).min(2),
		groundHeight: z.number(),
	}),
	// 3D 시점: 지도판을 눕히는 최대 각도(0이면 평면)
	tilt: z.number().min(0).max(60),
});

export type MapStoryProps = z.infer<typeof mapStorySchema>;

const C = {
	ink: '#0E1A2B',
	blue: '#3D6BF5',
	yellow: '#FFD43B',
	red: '#E0423A',
	green: '#2F9E5B',
};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.inOut(Easing.cubic);

type Cam = {s: number; tx: number; ty: number};

// Camera keyed by frame. Map layer uses transformOrigin 0 0, so a map-space
// point p lands on screen at t + p * s.
const useCamera = (props: MapStoryProps, routeD: string, length: number) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const at = (sec: number) => Math.round(sec * fps);
	const k = width / props.mapSize.width;
	const center = {x: width / 2, y: height / 2};
	const start = {x: props.start.x * k, y: props.start.y * k};

	const draw = interpolate(frame, [at(6), at(13)], [0, 1], {...clamp, easing: ease});
	const marker = getPointAtLength(routeD, Math.min(1, draw) * length) ?? start;

	const xs = props.route.map((p) => p.x * k);
	const ys = props.route.map((p) => p.y * k);
	const box = {
		x: (Math.min(...xs) + Math.max(...xs)) / 2,
		y: (Math.min(...ys) + Math.max(...ys)) / 2,
		s: Math.min(
			props.zoom,
			Math.max(1, Math.min(width / ((Math.max(...xs) - Math.min(...xs)) * 1.9), height / ((Math.max(...ys) - Math.min(...ys)) * 1.7))),
		),
	};

	let s: number;
	let f: {x: number; y: number};
	if (frame < at(3)) {
		s = interpolate(frame, [0, at(3)], [1.08, 1], {...clamp, easing: Easing.out(Easing.cubic)});
		f = center;
	} else if (frame < at(6)) {
		const p = interpolate(frame, [at(3), at(6)], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
		s = interpolate(p, [0, 1], [1, props.zoom]);
		f = {x: interpolate(p, [0, 1], [center.x, start.x]), y: interpolate(p, [0, 1], [center.y, start.y])};
	} else if (frame < at(13)) {
		s = props.zoom;
		f = marker;
	} else {
		const p = interpolate(frame, [at(13), at(15)], [0, 1], {...clamp, easing: ease});
		s = interpolate(p, [0, 1], [props.zoom, box.s]);
		f = {x: interpolate(p, [0, 1], [marker.x, box.x]), y: interpolate(p, [0, 1], [marker.y, box.y])};
	}
	const tx = Math.min(0, Math.max(width - width * s, center.x - f.x * s));
	const ty = Math.min(0, Math.max(height - height * s, center.y - f.y * s));
	return {cam: {s, tx, ty} as Cam, draw, marker, k};
};

const Pin: React.FC<{x: number; y: number; color: string; n: string}> = ({x, y, color, n}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const drop = spring({frame, fps, config: {damping: 12}});
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				translate: `-50% calc(-100% + ${interpolate(drop, [0, 1], [-80, 0])}px)`,
				opacity: interpolate(drop, [0, 0.3], [0, 1], clamp),
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
			}}
		>
			<div
				style={{
					width: 64,
					height: 64,
					borderRadius: 32,
					background: color,
					border: '6px solid white',
					boxShadow: '0 8px 20px rgba(0,0,0,.35)',
					color: 'white',
					fontSize: 28,
					fontWeight: 900,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				{n}
			</div>
			<div
				style={{
					width: 0,
					height: 0,
					borderLeft: '12px solid transparent',
					borderRight: '12px solid transparent',
					borderTop: '20px solid white',
					marginTop: -2,
				}}
			/>
		</div>
	);
};

const Bubble: React.FC<{x: number; y: number; label: string; sub: string}> = ({x, y, label, sub}) => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const p = spring({frame, fps, config: {damping: 14}, durationInFrames: 18});
	const half = 190;
	const left = Math.min(width - 48 - half, Math.max(48 + half, x));
	return (
		<div
			style={{
				position: 'absolute',
				left,
				top: y - 108,
				translate: '-50% -100%',
				scale: String(interpolate(p, [0, 1], [0.7, 1])),
				opacity: p,
				transformOrigin: '50% 100%',
			}}
		>
			<div
				style={{
					maxWidth: 360,
					background: '#fff',
					color: C.ink,
					borderRadius: 18,
					padding: '18px 28px',
					boxShadow: '0 14px 36px rgba(0,0,0,.28)',
					whiteSpace: 'nowrap',
				}}
			>
				<div style={{fontSize: 36, fontWeight: 900}}>{label}</div>
				{sub ? <div style={{fontSize: 24, fontWeight: 700, color: '#51607A', marginTop: 4}}>{sub}</div> : null}
			</div>
			<div
				style={{
					position: 'absolute',
					left: `calc(50% + ${x - left}px)`,
					bottom: -16,
					translate: '-50% 0',
					width: 0,
					height: 0,
					borderLeft: '14px solid transparent',
					borderRight: '14px solid transparent',
					borderTop: '18px solid #fff',
				}}
			/>
		</div>
	);
};

const TitleChip: React.FC<{title: string}> = ({title}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame, fps, config: {damping: 200}, durationInFrames: 20});
	return (
		<div
			style={{
				position: 'absolute',
				top: 54,
				left: 96,
				background: C.ink,
				color: 'white',
				borderRadius: 999,
				padding: '16px 34px',
				fontSize: 36,
				fontWeight: 900,
				display: 'flex',
				alignItems: 'center',
				gap: 16,
				boxShadow: '0 10px 28px rgba(0,0,0,.3)',
				opacity: p,
				translate: `${interpolate(p, [0, 1], [-40, 0])}px 0`,
			}}
		>
			<div style={{width: 16, height: 16, borderRadius: 8, background: C.yellow}} />
			{title}
		</div>
	);
};

const Outro: React.FC<{text: string}> = ({text}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame, fps, config: {damping: 200}, durationInFrames: 14});
	return (
		<AbsoluteFill style={{alignItems: 'flex-end', justifyContent: 'center', paddingRight: 120}}>
			<div
				style={{
					background: C.ink,
					color: 'white',
					borderRadius: 24,
					padding: '30px 64px',
					fontSize: 64,
					fontWeight: 900,
					borderLeft: `12px solid ${C.yellow}`,
					boxShadow: '0 20px 50px rgba(0,0,0,.4)',
					opacity: p,
					translate: `${interpolate(p, [0, 1], [80, 0])}px 0`,
				}}
			>
				{text}
			</div>
		</AbsoluteFill>
	);
};

const PERSPECTIVE = 1200;

// 기울어진 지도판 위의 점(기울이기 전 화면 좌표)이 실제 화면에 보이는 위치
const project = (q: {x: number; y: number}, tiltDeg: number, cx: number, cy: number) => {
	const t = (tiltDeg * Math.PI) / 180;
	const dx = q.x - cx;
	const dy = q.y - cy;
	const k = PERSPECTIVE / (PERSPECTIVE - dy * Math.sin(t));
	return {x: cx + dx * k, y: cy + dy * Math.cos(t) * k};
};

// 구름: 시작할 때는 구름을 뚫고 내려오고, 그 뒤에는 먼 하늘 쪽에 옅게 흐른다
const Clouds: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const through = interpolate(frame, [0, Math.round(1.6 * fps)], [1, 0], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{new Array(9).fill(0).map((_, i) => {
				const drift = ((frame * (0.5 + (i % 3) * 0.25) + i * 330) % (width + 900)) - 450;
				const near = i < 4;
				const sc = near ? interpolate(through, [0, 1], [2.6, 1]) : 1;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: near ? 160 + i * 430 - 300 * (1 - through) * (i % 2 ? -1 : 1) * 2 : drift,
							top: near ? 260 + (i % 2) * 380 : 40 + (i % 3) * 70,
							width: near ? 900 : 520,
							height: near ? 360 : 140,
							borderRadius: '50%',
							background: 'radial-gradient(closest-side, rgba(255,255,255,.95), rgba(255,255,255,0))',
							opacity: near ? through : 0.55,
							scale: sc,
							filter: 'blur(8px)',
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};

const Story2D: React.FC<MapStoryProps & {notice?: string}> = (raw) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const at = (sec: number) => Math.round(sec * fps);
	const [kakao, setKakao] = useState<KakaoResult>({status: 'loading'});

	// 카카오 지도가 준비되면 위도·경도를 지도 위 좌표로 바꿔 기존 경로·핀·카메라에 그대로 쓴다
	const geo = raw.geo;
	const kakaoOn = raw.mode === 'kakao';
	const geoPoints = [geo.start, geo.waypoint, geo.end, ...geo.route];
	const useKakao = kakaoOn && kakao.status === 'ready';
	const toMap = width / raw.mapSize.width;
	const props: MapStoryProps = useKakao
		? (() => {
				const pts = kakao.points.map((p) => ({x: p.x / toMap, y: p.y / toMap}));
				return {
					...raw,
					start: {...raw.start, ...pts[0]},
					waypoint: {...raw.waypoint, ...pts[1]},
					end: {...raw.end, ...pts[2]},
					route: pts.slice(3),
				};
			})()
		: raw;

	const k0 = width / props.mapSize.width;
	const routeD = props.route
		.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x * k0} ${p.y * k0}`)
		.join(' ');
	const length = getLength(routeD);
	const {cam, draw, marker, k} = useCamera(props, routeD, length);
	const {strokeDasharray, strokeDashoffset} = evolvePath(draw, routeD);

	// 3D 기울기: 높은 곳에서 비스듬히 날아들어 출발지로 내려가고, 마지막엔 경로 전체가 보이게 세운다
	const T = props.tilt;
	const tilt =
		frame < at(6)
			? interpolate(frame, [0, at(3), at(6)], [T * 1.15, T * 0.75, T], {...clamp, easing: ease})
			: interpolate(frame, [at(13), at(15)], [T, T * 0.45], {...clamp, easing: ease});
	const cx = width / 2;
	const cy = height / 2;
	const scr = (p: {x: number; y: number}) => project({x: cam.tx + p.x * k * cam.s, y: cam.ty + p.y * k * cam.s}, tilt, cx, cy);
	const sStart = scr(props.start);
	const sMid = scr(props.waypoint);
	const sEnd = scr(props.end);
	const line = 1 / cam.s;
	const haze = interpolate(tilt, [0, 60], [0, 1], clamp);

	return (
		<AbsoluteFill style={{fontFamily, background: 'linear-gradient(180deg, #6FA8F0 0%, #A9CCF5 30%, #DDEBFA 55%)', overflow: 'hidden'}}>
			<AbsoluteFill style={{perspective: PERSPECTIVE, perspectiveOrigin: '50% 50%'}}>
				<AbsoluteFill style={{transform: `rotateX(${tilt}deg)`, transformOrigin: '50% 50%'}}>
					<AbsoluteFill
						style={{
							transformOrigin: '0 0',
							transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})`,
							translate: '-102.9px -18.5px'
						}}
					>
						{kakaoOn && kakao.status !== 'error' ? (
							<KakaoMap width={width} height={height} points={geoPoints} fit={geo.route} onResult={setKakao} />
						) : null}
						{!useKakao ? <Img src={staticFile(props.mapSrc)} style={{width, height, opacity: kakaoOn && kakao.status === 'loading' ? 0 : 1}} /> : null}
						<AbsoluteFill style={{background: 'rgba(14,26,43,.12)', left: -width, top: -height, width: width * 3, height: height * 3}} />
						<svg viewBox={`0 0 ${width} ${height}`} style={{position: 'absolute', inset: 0, width, height, overflow: 'visible'}}>
							<path d={routeD} fill="none" stroke="#FFFFFF" strokeWidth={18 * line} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset} opacity={draw > 0 ? 0.95 : 0} />
							<path d={routeD} fill="none" stroke={C.blue} strokeWidth={10 * line} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset} opacity={draw > 0 ? 1 : 0} />
							{draw > 0 ? <circle cx={marker.x} cy={marker.y} r={20 * line} fill={C.yellow} stroke={C.ink} strokeWidth={6 * line} /> : null}
						</svg>
					</AbsoluteFill>
				</AbsoluteFill>
			</AbsoluteFill>

			{/* 대기: 먼 쪽(화면 위)일수록 하늘빛으로 흐려진다 */}
			<AbsoluteFill
				style={{
					background: 'linear-gradient(180deg, rgba(214,232,252,.95) 0%, rgba(214,232,252,.55) 18%, rgba(214,232,252,0) 45%)',
					opacity: haze,
				}}
			/>
			<Clouds />

			<TitleChip title={props.title} />

			<Sequence from={at(3)} name="출발 핀">
				<Pin x={sStart.x} y={sStart.y} color={C.red} n="1" />
			</Sequence>
			<Sequence from={at(3.4)} durationInFrames={at(9.6)} name="출발 말풍선">
				<Bubble x={sStart.x} y={sStart.y} label={props.start.label} sub={props.start.sub} />
			</Sequence>
			<Sequence from={at(13)} name="중간 핀">
				<Pin x={sMid.x} y={sMid.y} color={C.blue} n="2" />
			</Sequence>
			<Sequence from={at(13.3)} durationInFrames={at(3.7)} name="중간 말풍선">
				<Bubble x={sMid.x} y={sMid.y} label={props.waypoint.label} sub={props.waypoint.sub} />
			</Sequence>
			<Sequence from={at(13.6)} name="도착 핀">
				<Pin x={sEnd.x} y={sEnd.y} color={C.green} n="3" />
			</Sequence>
			<Sequence from={at(13.9)} durationInFrames={at(3.1)} name="도착 말풍선">
				<Bubble x={sEnd.x} y={sEnd.y} label={props.end.label} sub={props.end.sub} />
			</Sequence>

			<Sequence from={at(17)} name="아웃트로">
				<Outro text={props.outro} />
			</Sequence>

			<div
				style={{
					position: 'absolute',
					right: 24,
					bottom: 16,
					fontSize: 20,
					fontWeight: 700,
					color: 'rgba(14,26,43,.75)',
					background: 'rgba(255,255,255,.7)',
					padding: '4px 12px',
					borderRadius: 8,
				}}
			>
				{useKakao ? '지도 데이터 © Kakao' : props.mapCredit}
			</div>
			{raw.notice || (kakaoOn && kakao.status === 'error') ? (
				<div
					style={{
						position: 'absolute',
						right: 24,
						top: 24,
						maxWidth: 620,
						fontSize: 22,
						fontWeight: 700,
						color: '#fff',
						background: 'rgba(224,66,58,.92)',
						padding: '8px 14px',
						borderRadius: 10,
					}}
				>
					{raw.notice ?? `카카오맵: ${kakao.status === 'error' ? kakao.message : ''} → 예시 지도로 표시 중`}
				</div>
			) : null}
		</AbsoluteFill>
	);
};

// ── Google 실사 3D (three.js 3d-tiles 예제 방식) ─────────────────────
type LL = {lat: number; lng: number};
const R_EARTH = 6371000;
const distM = (a: LL, b: LL) => {
	const p1 = (a.lat * Math.PI) / 180;
	const p2 = (b.lat * Math.PI) / 180;
	const dp = p2 - p1;
	const dl = ((b.lng - a.lng) * Math.PI) / 180;
	const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
	return 2 * R_EARTH * Math.asin(Math.sqrt(h));
};
const bearingDeg = (a: LL, b: LL) => {
	const p1 = (a.lat * Math.PI) / 180;
	const p2 = (b.lat * Math.PI) / 180;
	const dl = ((b.lng - a.lng) * Math.PI) / 180;
	const y = Math.sin(dl) * Math.cos(p2);
	const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
	return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
};

type View = {t: LL; range: number; heading: number; pitch: number};
const mixView = (a: View, b: View, p: number): View => {
	let dh = b.heading - a.heading;
	if (dh > 180) dh -= 360;
	if (dh < -180) dh += 360;
	return {
		t: {lat: a.t.lat + (b.t.lat - a.t.lat) * p, lng: a.t.lng + (b.t.lng - a.t.lng) * p},
		range: Math.exp(Math.log(a.range) + (Math.log(b.range) - Math.log(a.range)) * p),
		heading: a.heading + dh * p,
		pitch: a.pitch + (b.pitch - a.pitch) * p,
	};
};
// 목표 지점을 range(m) 떨어진 곳에서 heading 방향으로, pitch만큼 내려다보는 카메라
const lookAt = (v: View, ground: number): Pose => {
	const pr = (v.pitch * Math.PI) / 180;
	const hr = (v.heading * Math.PI) / 180;
	const horiz = v.range * Math.cos(pr);
	const up = v.range * Math.sin(pr);
	return {
		lat: v.t.lat - (horiz * Math.cos(hr)) / 111320,
		lng: v.t.lng - (horiz * Math.sin(hr)) / (111320 * Math.cos((v.t.lat * Math.PI) / 180)),
		height: ground + up,
		heading: v.heading,
		pitch: v.pitch,
	};
};

const Story3D: React.FC<MapStoryProps & {gis: boolean}> = ({gis, ...props}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const at = (sec: number) => Math.round(sec * fps);
	const [attr, setAttr] = useState('');
	const [err, setErr] = useState<string | null>(null);
	const g = props.geo;
	const H = g.groundHeight;
	const route = g.route;

	// 경로 위 진행 위치(거리 기준)
	const cum = [0];
	for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + distM(route[i - 1], route[i]));
	const total = cum[cum.length - 1];
	const draw = interpolate(frame, [at(6), at(13)], [0, 1], {...clamp, easing: ease});
	const d = draw * total;
	let seg = 1;
	while (seg < route.length - 1 && cum[seg] < d) seg++;
	const segP = cum[seg] === cum[seg - 1] ? 0 : (d - cum[seg - 1]) / (cum[seg] - cum[seg - 1]);
	const marker: LL = {
		lat: route[seg - 1].lat + (route[seg].lat - route[seg - 1].lat) * Math.min(1, segP),
		lng: route[seg - 1].lng + (route[seg].lng - route[seg - 1].lng) * Math.min(1, segP),
	};

	// 카메라 동선: 높은 하늘 → 출발지로 내려가기 → 마커 따라가기 → 경로 전체 보기(천천히 회전)
	const lats = route.map((p) => p.lat);
	const lngs = route.map((p) => p.lng);
	const center = {lat: (Math.min(...lats) + Math.max(...lats)) / 2, lng: (Math.min(...lngs) + Math.max(...lngs)) / 2};
	const span = Math.max(distM({lat: Math.min(...lats), lng: center.lng}, {lat: Math.max(...lats), lng: center.lng}), distM({lat: center.lat, lng: Math.min(...lngs)}, {lat: center.lat, lng: Math.max(...lngs)}));
	const overview = Math.max(2500, span * 2.1);
	const heading = bearingDeg(route[0], route[route.length - 1]);
	const K0: View = {t: center, range: overview * 1.5, heading: heading - 45, pitch: 62};
	const K1: View = {t: center, range: overview * 0.95, heading: heading - 15, pitch: 50};
	const K2: View = {t: route[0], range: 1300, heading, pitch: 42};
	const KF: View = {t: marker, range: 1300 - 200 * draw, heading, pitch: 42 - 2 * draw};
	const K3: View = {t: center, range: overview, heading: heading + 10, pitch: 55};
	const K4: View = {...K3, heading: heading + 25};
	const view =
		frame < at(3)
			? mixView(K0, K1, interpolate(frame, [0, at(3)], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)}))
			: frame < at(6)
				? mixView(K1, K2, interpolate(frame, [at(3), at(6)], [0, 1], {...clamp, easing: ease}))
				: frame < at(13)
					? KF
					: frame < at(15)
						? mixView(KF, K3, interpolate(frame, [at(13), at(15)], [0, 1], {...clamp, easing: ease}))
						: mixView(K3, K4, interpolate(frame, [at(15), at(18)], [0, 1], clamp));
	const pose = lookAt(view, H);

	// 3D 렌더와 똑같은 카메라로 경로·핀의 화면 위치를 계산한다
	const camera = useMemo(() => (gis ? makeCityCamera(width, height) : makeCamera(width, height)), [gis, width, height]);
	if (gis) applyCityView(camera, view);
	else applyPose(camera, pose);
	const P = (p: LL) => (gis ? projectCity(camera, p.lat, p.lng, 2, width, height) : projectGeo(camera, p.lat, p.lng, H, width, height));
	const OFF = {x: -9999, y: -9999};
	const drawn = [...route.slice(0, seg), marker].map(P).filter((q): q is {x: number; y: number} => q !== null);
	const routeD = drawn.map((q, i) => `${i === 0 ? 'M' : 'L'} ${q.x} ${q.y}`).join(' ');
	const mk = P(marker);
	const sStart = P(g.start) ?? OFF;
	const sMid = P(g.waypoint) ?? OFF;
	const sEnd = P(g.end) ?? OFF;

	return (
		<AbsoluteFill style={{fontFamily, background: 'linear-gradient(180deg, #4E86D9 0%, #8DB9EE 35%, #CFE3F8 60%, #E9F1FA 100%)', overflow: 'hidden'}}>
			{gis ? <City3D view={view} /> : <Globe3D pose={pose} onAttribution={setAttr} onError={setErr} />}
			{/* 대기: 먼 쪽(화면 위)이 하늘빛으로 흐려진다 */}
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(205,226,250,.75) 0%, rgba(205,226,250,.3) 22%, rgba(205,226,250,0) 45%)'}} />

			<svg viewBox={`0 0 ${width} ${height}`} style={{position: 'absolute', inset: 0, width, height}}>
				{draw > 0 && drawn.length > 1 ? (
					<>
						<path d={routeD} fill="none" stroke="#FFFFFF" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />
						<path d={routeD} fill="none" stroke={C.blue} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
					</>
				) : null}
				{draw > 0 && mk ? <circle cx={mk.x} cy={mk.y} r={20} fill={C.yellow} stroke={C.ink} strokeWidth={6} /> : null}
			</svg>
			<Clouds />

			<TitleChip title={props.title} />

			<Sequence from={at(3)} name="출발 핀">
				<Pin x={sStart.x} y={sStart.y} color={C.red} n="1" />
			</Sequence>
			<Sequence from={at(3.4)} durationInFrames={at(9.6)} name="출발 말풍선">
				<Bubble x={sStart.x} y={sStart.y} label={props.start.label} sub={props.start.sub} />
			</Sequence>
			<Sequence from={at(13)} name="중간 핀">
				<Pin x={sMid.x} y={sMid.y} color={C.blue} n="2" />
			</Sequence>
			<Sequence from={at(13.3)} durationInFrames={at(3.7)} name="중간 말풍선">
				<Bubble x={sMid.x} y={sMid.y} label={props.waypoint.label} sub={props.waypoint.sub} />
			</Sequence>
			<Sequence from={at(13.6)} name="도착 핀">
				<Pin x={sEnd.x} y={sEnd.y} color={C.green} n="3" />
			</Sequence>
			<Sequence from={at(13.9)} durationInFrames={at(3.1)} name="도착 말풍선">
				<Bubble x={sEnd.x} y={sEnd.y} label={props.end.label} sub={props.end.sub} />
			</Sequence>

			<Sequence from={at(17)} name="아웃트로">
				<Outro text={props.outro} />
			</Sequence>

			<div
				style={{
					position: 'absolute',
					right: 24,
					bottom: 16,
					maxWidth: 900,
					fontSize: 20,
					fontWeight: 700,
					color: 'rgba(14,26,43,.8)',
					background: 'rgba(255,255,255,.75)',
					padding: '4px 12px',
					borderRadius: 8,
				}}
			>
				{gis ? '건물: 국토교통부 GIS건물통합정보(브이월드) · 경로는 대략적인 선' : `Google · 지도 데이터 ${attr || '©Google'}`}
			</div>
			{err ? (
				<div style={{position: 'absolute', right: 24, top: 24, maxWidth: 620, fontSize: 22, fontWeight: 700, color: '#fff', background: 'rgba(224,66,58,.92)', padding: '8px 14px', borderRadius: 10}}>
					3D 타일 오류: {err}
				</div>
			) : null}
		</AbsoluteFill>
	);
};

export const MapStory: React.FC<MapStoryProps> = (props) => {
	if (props.mode === 'gis3d') return <Story3D {...props} gis />;
	if (props.mode === 'google3d') {
		return has3DKey() ? (
			<Story3D {...props} gis={false} />
		) : (
			<Story2D {...props} notice=".env에 REMOTION_GOOGLE_MAPS_KEY(또는 REMOTION_CESIUM_ION_TOKEN)를 넣으면 실사 3D 지도가 나와요 → 지금은 예시 지도" />
		);
	}
	return <Story2D {...props} />;
};
