import { ReelsCaption } from '../../Reels-Caption/src/ReelsCaption';
import React from 'react';
import {
	AbsoluteFill,
	Sequence,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
	Easing,
	Interactive,
	CanvasImage,
	staticFile,
} from 'remotion';
import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import {z} from 'zod';
import {lensZoom} from '@/components/remocn/lens-zoom';

const {fontFamily} = loadFont('normal', {
	weights: ['500', '700', '900'],
	subsets: ['korean', 'latin'],
	ignoreTooManyRequestsWarning: true,
});

const daySchema = z.object({
	label: z.string(),
	date: z.string(),
	weekday: z.string(),
	main: z.string(),
	description: z.string(),
	min: z.number(),
	max: z.number(),
	pop: z.number(),
	partial: z.boolean(),
});
type Day = z.infer<typeof daySchema>;

const okWeather = z.object({
	ok: z.literal(true),
	place: z.string(),
	source: z.enum(['env', 'gps', 'fallback']),
	main: z.string(),
	description: z.string(),
	night: z.boolean(),
	temp: z.number(),
	feelsLike: z.number(),
	tempMin: z.number(),
	tempMax: z.number(),
	humidity: z.number(),
	wind: z.number(),
	time: z.string(),
	days: z.array(daySchema),
});
const errWeather = z.object({ok: z.literal(false), error: z.string()});

export const weatherVideoSchema = z.object({
	useMyLocation: z.boolean(),
	cta: z.string(),
	weather: z.union([okWeather, errWeather]).nullable(),
});

export type WeatherVideoProps = z.infer<typeof weatherVideoSchema>;
export type WeatherData = z.infer<typeof okWeather> | z.infer<typeof errWeather>;
type OkWeather = z.infer<typeof okWeather>;

type Kind = 'sun' | 'moon' | 'cloud' | 'rain' | 'storm' | 'snow' | 'mist';

const kindOf = (main: string | null, night: boolean): Kind => {
	switch (main) {
		case null:
			return 'cloud';
		case 'Clear':
			return night ? 'moon' : 'sun';
		case 'Rain':
		case 'Drizzle':
			return 'rain';
		case 'Thunderstorm':
			return 'storm';
		case 'Snow':
			return 'snow';
		case 'Clouds':
			return 'cloud';
		default:
			return 'mist';
	}
};

const SKY: Record<Kind, [string, string, string]> = {
	sun: ['#2F8CFF', '#6FB8FF', '#BFE3FF'],
	moon: ['#0B1640', '#22307A', '#4A4F9C'],
	cloud: ['#5C7FA8', '#8FA9C8', '#C9D6E6'],
	rain: ['#34495E', '#5B7189', '#8A9BB0'],
	storm: ['#1D2433', '#3A4255', '#5E6678'],
	snow: ['#8DB3D9', '#B9D2EA', '#EAF3FB'],
	mist: ['#8C9AAB', '#B3BECB', '#DCE2E9'],
};

const C = {yellow: '#FFD43B', ink: '#0E1A2B', white: '#FFFFFF'};
const SHADOW = '0 4px 16px rgba(0,0,0,.35)';

// ── 배경: 하늘 + 날씨 입자 ─────────────────────────────
const Sky: React.FC<{kind: Kind}> = ({kind}) => {
	const frame = useCurrentFrame();
	const [a, b, c] = SKY[kind];
	const drift = (frame * 0.6) % 1400;
	return (
		<AbsoluteFill style={{background: `linear-gradient(180deg, ${a} 0%, ${b} 55%, ${c} 100%)`}}>
			{kind === 'sun' ? (
				<div
					style={{
						position: 'absolute',
						left: 640,
						top: -260,
						width: 900,
						height: 900,
						borderRadius: '50%',
						background: 'radial-gradient(circle, rgba(255,240,170,.55) 0%, rgba(255,240,170,0) 65%)',
					}}
				/>
			) : null}
			{kind === 'moon'
				? new Array(40).fill(0).map((_, i) => {
						const tw = 0.4 + 0.6 * Math.abs(Math.sin(frame / 20 + i * 1.7));
						return (
							<div
								key={i}
								style={{
									position: 'absolute',
									left: (i * 271) % 1080,
									top: (i * 157) % 1300,
									width: i % 5 === 0 ? 7 : 4,
									height: i % 5 === 0 ? 7 : 4,
									borderRadius: '50%',
									background: '#fff',
									opacity: tw,
								}}
							/>
						);
					})
				: null}
			{/* 떠다니는 배경 구름 */}
			{[0, 1, 2, 3].map((i) => {
				const x = ((i * 380 + drift * (0.6 + i * 0.15)) % 1700) - 400;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: x,
							top: 260 + i * 330,
							width: 420 + i * 40,
							height: 130,
							borderRadius: 130,
							background: 'rgba(255,255,255,.22)',
							filter: 'blur(6px)',
						}}
					/>
				);
			})}
			{kind === 'rain' || kind === 'storm'
				? new Array(70).fill(0).map((_, i) => {
						const speed = 38 + (i % 5) * 6;
						const y = ((frame * speed + i * 397) % 2200) - 200;
						return (
							<div
								key={i}
								style={{
									position: 'absolute',
									left: (i * 149) % 1100,
									top: y,
									width: 4,
									height: 60,
									borderRadius: 4,
									background: 'rgba(220,235,255,.55)',
									rotate: '12deg',
								}}
							/>
						);
					})
				: null}
			{kind === 'snow'
				? new Array(60).fill(0).map((_, i) => {
						const y = ((frame * (3 + (i % 4)) + i * 331) % 2100) - 100;
						const x = ((i * 181) % 1080) + Math.sin(frame / 25 + i) * 30;
						const s = 8 + (i % 4) * 5;
						return (
							<div
								key={i}
								style={{
									position: 'absolute',
									left: x,
									top: y,
									width: s,
									height: s,
									borderRadius: '50%',
									background: 'rgba(255,255,255,.9)',
								}}
							/>
						);
					})
				: null}
			{kind === 'storm' && frame % 75 > 70 ? (
				<AbsoluteFill style={{background: 'rgba(255,255,255,.35)'}} />
			) : null}
			{kind === 'mist'
				? [0, 1, 2].map((i) => (
						<div
							key={i}
							style={{
								position: 'absolute',
								left: -200 + Math.sin(frame / 60 + i * 2) * 120,
								top: 500 + i * 420,
								width: 1500,
								height: 220,
								borderRadius: 220,
								background: 'rgba(255,255,255,.28)',
								filter: 'blur(30px)',
							}}
						/>
					))
				: null}
		</AbsoluteFill>
	);
};

// ── 귀여운 캐릭터 ─────────────────────────────────────
const Face: React.FC<{cx: number; cy: number; blink: boolean; color?: string}> = ({cx, cy, blink, color = C.ink}) => (
	<g>
		{blink ? (
			<>
				<rect x={cx - 34} y={cy - 4} width={20} height={6} rx={3} fill={color} />
				<rect x={cx + 14} y={cy - 4} width={20} height={6} rx={3} fill={color} />
			</>
		) : (
			<>
				<ellipse cx={cx - 24} cy={cy} rx={9} ry={12} fill={color} />
				<ellipse cx={cx + 24} cy={cy} rx={9} ry={12} fill={color} />
				<circle cx={cx - 21} cy={cy - 4} r={3.5} fill="#fff" />
				<circle cx={cx + 27} cy={cy - 4} r={3.5} fill="#fff" />
			</>
		)}
		<ellipse cx={cx - 46} cy={cy + 20} rx={13} ry={8} fill="#FF8FA3" opacity={0.7} />
		<ellipse cx={cx + 46} cy={cy + 20} rx={13} ry={8} fill="#FF8FA3" opacity={0.7} />
		<path d={`M ${cx - 12} ${cy + 18} Q ${cx} ${cy + 30} ${cx + 12} ${cy + 18}`} stroke={color} strokeWidth={5} fill="none" strokeLinecap="round" />
	</g>
);

const CloudShape: React.FC<{fill: string}> = ({fill}) => (
	<g fill={fill}>
		<circle cx={90} cy={130} r={52} />
		<circle cx={150} cy={100} r={70} />
		<circle cx={212} cy={132} r={50} />
		<rect x={60} y={120} width={180} height={62} rx={31} />
	</g>
);

const Character: React.FC<{kind: Kind}> = ({kind}) => {
	const frame = useCurrentFrame();
	const blink = frame % 96 > 90;
	const spin = frame * 0.8;
	switch (kind) {
		case 'sun':
			return (
				<svg width={300} height={300} viewBox="0 0 300 300">
					<g style={{transformOrigin: '150px 150px', rotate: `${spin}deg`}}>
						{new Array(10).fill(0).map((_, i) => (
							<rect key={i} x={142} y={8} width={16} height={46} rx={8} fill="#FFB020" transform={`rotate(${i * 36} 150 150)`} />
						))}
					</g>
					<circle cx={150} cy={150} r={82} fill="#FFD43B" stroke="#FFB020" strokeWidth={6} />
					<Face cx={150} cy={148} blink={blink} />
				</svg>
			);
		case 'moon':
			return (
				<svg width={300} height={300} viewBox="0 0 300 300">
					<circle cx={150} cy={150} r={95} fill="#FFE9A8" />
					<circle cx={115} cy={110} r={14} fill="#F2D27A" />
					<circle cx={195} cy={200} r={10} fill="#F2D27A" />
					<path d="M 112 140 q 12 10 24 0 M 164 140 q 12 10 24 0" stroke={C.ink} strokeWidth={6} fill="none" strokeLinecap="round" />
					<ellipse cx={104} cy={170} rx={13} ry={8} fill="#FF8FA3" opacity={0.7} />
					<ellipse cx={196} cy={170} rx={13} ry={8} fill="#FF8FA3" opacity={0.7} />
					<path d="M 140 172 Q 150 180 160 172" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
					<text x={228} y={78} fontSize={40} fontWeight={900} fill="#fff" fontFamily={fontFamily}>z</text>
				</svg>
			);
		case 'rain':
			return (
				<svg width={300} height={300} viewBox="0 0 300 300">
					{/* 우산 */}
					<path d="M 40 110 Q 150 -10 260 110 Z" fill="#FF6B8B" />
					<path d="M 40 110 Q 77 90 113 110 Q 150 90 187 110 Q 223 90 260 110" fill="#E04E70" />
					<rect x={146} y={104} width={8} height={70} fill="#5B3A29" />
					{/* 빗방울 몸 */}
					<path d="M 150 150 C 110 205 95 228 95 248 A 55 55 0 0 0 205 248 C 205 228 190 205 150 150 Z" fill="#5EB8FF" stroke="#2F8CE0" strokeWidth={5} />
					<Face cx={150} cy={242} blink={blink} />
				</svg>
			);
		case 'storm':
			return (
				<svg width={300} height={300} viewBox="0 0 300 300">
					<CloudShape fill="#7C8799" />
					<path d="M 150 182 L 128 236 L 152 236 L 136 290 L 186 222 L 160 222 L 176 182 Z" fill="#FFD43B" stroke="#E0A800" strokeWidth={4} />
					<Face cx={150} cy={135} blink={blink} color="#fff" />
				</svg>
			);
		case 'snow':
			return (
				<svg width={300} height={300} viewBox="0 0 300 300">
					<circle cx={150} cy={210} r={72} fill="#FFFFFF" stroke="#CFE0F0" strokeWidth={5} />
					<circle cx={150} cy={112} r={58} fill="#FFFFFF" stroke="#CFE0F0" strokeWidth={5} />
					<rect x={102} y={44} width={96} height={18} rx={9} fill="#3D6BF5" />
					<path d="M 112 50 Q 150 0 188 50 Z" fill="#3D6BF5" />
					<circle cx={150} cy={10} r={12} fill="#FFD43B" />
					<path d="M 96 158 Q 150 178 204 158 L 204 172 Q 150 192 96 172 Z" fill="#E0423A" />
					<Face cx={150} cy={112} blink={blink} />
					<path d="M 150 128 L 176 134 L 150 138 Z" fill="#FF8A3D" />
				</svg>
			);
		case 'mist':
			return (
				<svg width={300} height={300} viewBox="0 0 300 300" opacity={0.95}>
					<CloudShape fill="#F2F5F9" />
					<rect x={70} y={200} width={160} height={14} rx={7} fill="#fff" opacity={0.8} />
					<rect x={100} y={228} width={120} height={14} rx={7} fill="#fff" opacity={0.6} />
					<Face cx={150} cy={138} blink={blink} />
				</svg>
			);
		default:
			return (
				<svg width={300} height={300} viewBox="0 0 300 300">
					<CloudShape fill="#FFFFFF" />
					<Face cx={150} cy={138} blink={blink} />
				</svg>
			);
	}
};

// 화면 아래쪽을 부드럽게 돌아다니는 움직임(프레임만으로 계산 → 렌더 결과가 항상 같다)
// 바깥 "캐릭터" 상자(1080×460)를 Studio에서 옮기거나 키우면 돌아다니는 구역 전체가 함께 바뀐다
const Wanderer: React.FC<{kind: Kind}> = ({kind}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	// 캐릭터(240px)가 기울고 출렁여도 "캐릭터" 상자(1080×460, 화면 안) 밖으로 나가지 않게 중심 위치에 한계를 둔다
	const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
	const x = clamp(540 + 320 * Math.sin(t * 0.42) + 70 * Math.sin(t * 1.1 + 0.6), 150, 930);
	const y = clamp(230 + 70 * Math.sin(t * 0.33 + 1.2) + 25 * Math.sin(t * 0.9), 205, 315);
	const vx = 320 * 0.42 * Math.cos(t * 0.42) + 70 * 1.1 * Math.cos(t * 1.1 + 0.6);
	const facing = Math.tanh(vx / 60);
	const bob = Math.sin(t * 5) * 12;
	const enter = spring({frame, fps, config: {damping: 12}, durationInFrames: 20});
	return (
		<div
			style={{
				position: 'absolute',
				left: x - 120,
				top: y - 120 + bob,
				width: 240,
				height: 240,
				rotate: `${Math.sin(t * 2.2) * 6}deg`,
				scale: `${(0.85 + 0.15 * enter) * (0.9 + 0.1 * Math.abs(facing)) * (facing < 0 ? -1 : 1)} ${0.85 + 0.15 * enter}`,
				filter: 'drop-shadow(0 18px 24px rgba(0,0,0,.22))',
			}}
		>
			<div style={{width: 300, height: 300, scale: 0.8, transformOrigin: '0 0'}}>
				<Character kind={kind} />
			</div>
		</div>
	);
};

// 등장 애니메이션만 담당하는 껍데기(모양은 안쪽 Interactive 요소에서 고친다)
const PopIn: React.FC<{delay: number; from?: number; children: React.ReactNode}> = ({delay, from = 0.85, children}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame: frame - delay, fps, config: {damping: 12}, durationInFrames: 18});
	return <div style={{scale: interpolate(p, [0, 1], [from, 1])}}>{children}</div>;
};

// remocn Lens Zoom 전환의 "들어오는 절반"만 글자 하나에 쓴다:
// 렌즈처럼 휘어진 채 크게(135%) 들어와 흐림·회전·흔들림이 풀리며 제자리(100%)에 내려앉는다
const LensZoomEffect = lensZoom().component;
const noop = () => undefined;
const LensZoomIn: React.FC<{delay: number; duration: number; width: number; height: number; margin?: string; children: React.ReactNode}> = ({
	delay,
	duration,
	width,
	height,
	margin,
	children,
}) => {
	const frame = useCurrentFrame();
	const progress = interpolate(frame, [delay, delay + duration], [0.5, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<div style={{position: 'relative', width, height, margin, opacity: frame < delay ? 0 : 1}}>
			<LensZoomEffect
				presentationDirection="entering"
				presentationProgress={progress}
				presentationDurationInFrames={duration * 2}
				passedProps={{width, height, backgroundColor: 'transparent', shakeTranslatePx: 30}}
				bothEnteringAndExiting={false}
				onElementImage={noop}
				onUnmount={noop}
			>
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>{children}</AbsoluteFill>
			</LensZoomEffect>
		</div>
	);
};

// ── 글자 장면 ─────────────────────────────────────────
const Hook: React.FC<{w: OkWeather | null; error?: string}> = ({w, error}) => {
	const frame = useCurrentFrame();
	const out = interpolate(frame, [75, 90], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const lo = w && w.days.length ? Math.min(...w.days.map((d) => d.min)) : null;
	const hi = w && w.days.length ? Math.max(...w.days.map((d) => d.max)) : null;
	return (
		<AbsoluteFill style={{alignItems: 'center', paddingTop: 320, opacity: out, textAlign: 'center'}}>
			<PopIn delay={0}>
				<Interactive.Div name="후킹 · 장소" style={{fontSize: 60, fontWeight: 900, color: '#FFFFFF', textShadow: '0 4px 16px rgba(0,0,0,.35)'}}>
					📍 {w ? w.place : '우리 동네'}
				</Interactive.Div>
			</PopIn>
			<LensZoomIn delay={3} duration={18} width={1800} height={800} margin="-310px -360px">
				<Interactive.Div name="후킹 · 제목" style={{fontSize: 92, fontWeight: 900, color: '#FFFFFF', textShadow: '0 4px 16px rgba(0,0,0,.35)'}}>
					{w ? `${w.days.length}일 날씨 한눈에` : '날씨 확인 중'}
				</Interactive.Div>
			</LensZoomIn>
			<PopIn delay={7} from={0.8}>
				<Interactive.Div name="후킹 · 기온 범위" style={{fontSize: 190, fontWeight: 900, color: '#FFD43B', lineHeight: 1.1, textShadow: '0 4px 16px rgba(0,0,0,.35)'}}>
					{lo !== null && hi !== null ? `${lo}° ~ ${hi}°` : '?°'}
				</Interactive.Div>
			</PopIn>
			<PopIn delay={11}>
				<Interactive.Div name="후킹 · 지금 날씨" style={{fontSize: 52, fontWeight: 700, color: '#FFFFFF', textShadow: '0 4px 16px rgba(0,0,0,.35)'}}>
					{w ? `지금 ${w.temp}° · ${w.description}` : error ?? ''}
				</Interactive.Div>
			</PopIn>
		</AbsoluteFill>
	);
};

// 예보 한 줄. 안쪽 부분(요일·아이콘·설명·최저·막대·최고·강수)은 6줄이 같은 코드를 쓰므로
// 그중 하나를 고치면 6줄 모두 같이 바뀐다. 줄마다 따로 고치려면 바깥 "예보 N" 요소를 고른다.
const DayRow: React.FC<{d?: Day; i: number; active: boolean; lo: number; hi: number}> = ({d, i, active, lo, hi}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	if (!d) return null;
	const p = spring({frame: frame - 6 - i * 5, fps, config: {damping: 16}, durationInFrames: 20});
	const range = Math.max(1, hi - lo);
	const left = ((d.min - lo) / range) * 100;
	const width = Math.max(6, ((d.max - d.min) / range) * 100);
	return (
		<div
			style={{
				display: 'flex',
				alignItems: 'center',
				gap: 14,
				height: 88,
				padding: '0 18px',
				borderRadius: 26,
				background: active ? 'rgba(255,212,59,.32)' : 'rgba(255,255,255,0)',
				border: active ? '2px solid rgba(255,212,59,.9)' : '2px solid rgba(255,255,255,0)',
				opacity: p,
				translate: `${interpolate(p, [0, 1], [40, 0])}px 0`,
				scale: active ? 1.03 : 1,
			}}
		>
			<Interactive.Div name="예보 · 요일" style={{width: 118}}>
				<div style={{fontSize: 40, fontWeight: 900, lineHeight: 1.05}}>{d.label}{d.partial ? '*' : ''}</div>
				<div style={{fontSize: 24, fontWeight: 700, opacity: 0.85}}>{d.date}</div>
			</Interactive.Div>
			<Interactive.Div name="예보 · 아이콘" style={{width: 76, height: 76}}>
				<div style={{width: 300, height: 300, scale: 76 / 300, transformOrigin: '0 0'}}>
					<Character kind={kindOf(d.main, false)} />
				</div>
			</Interactive.Div>
			<Interactive.Div name="예보 · 날씨 설명" style={{width: 176, fontSize: 32, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
				{d.description}
			</Interactive.Div>
			<Interactive.Div name="예보 · 최저" style={{width: 76, textAlign: 'right', fontSize: 36, fontWeight: 900, color: '#D6ECFF'}}>
				{d.min}°
			</Interactive.Div>
			<Interactive.Div name="예보 · 온도 막대" style={{flex: 1, height: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.25)', position: 'relative'}}>
				<div
					style={{
						position: 'absolute',
						left: `${left}%`,
						width: `${width}%`,
						top: 0,
						bottom: 0,
						borderRadius: 14,
						background: 'linear-gradient(90deg, #8FD3FF, #FFD43B)',
					}}
				/>
			</Interactive.Div>
			<Interactive.Div name="예보 · 최고" style={{width: 76, fontSize: 36, fontWeight: 900, color: '#FFFFFF'}}>
				{d.max}°
			</Interactive.Div>
			<Interactive.Div name="예보 · 강수확률" style={{width: 84, fontSize: 26, fontWeight: 700, color: '#D6ECFF', textAlign: 'right'}}>
				{d.pop >= 20 ? `☔${d.pop}%` : ''}
			</Interactive.Div>
		</div>
	);
};

const WeekCard: React.FC<{w: OkWeather | null; error?: string; activeIndex: number}> = ({w, error, activeIndex}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame, fps, config: {damping: 16}, durationInFrames: 24});
	const out = interpolate(frame, [255, 270], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const days = w ? w.days : [];
	const lo = days.length ? Math.min(...days.map((d) => d.min)) : 0;
	const hi = days.length ? Math.max(...days.map((d) => d.max)) : 1;
	return (
		// 바깥 div는 등장·퇴장 애니메이션만, 카드 모양은 "유리 카드"에서 고친다
		<div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: p * out, translate: `0 ${interpolate(p, [0, 1], [80, 0])}px`}}>
			<Interactive.Div
				name="유리 카드"
				style={{
					position: 'absolute',
					left: 44,
					top: 330,
					width: 992,
					boxSizing: 'border-box',
					padding: '34px 26px 28px',
					borderRadius: 56,
					background: 'linear-gradient(145deg, rgba(255,255,255,.34), rgba(255,255,255,.12))',
					border: '2px solid rgba(255,255,255,.55)',
					boxShadow: '0 30px 80px rgba(10,25,60,.25), inset 0 1px 0 rgba(255,255,255,.6)',
					backdropFilter: 'blur(26px) saturate(150%)',
					color: '#FFFFFF',
				}}
			>
				<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '0 18px 14px'}}>
					<Interactive.Div name="카드 · 장소" style={{fontSize: 44, fontWeight: 900, textShadow: '0 4px 16px rgba(0,0,0,.35)'}}>
						📍 {w ? w.place : '날씨'}
					</Interactive.Div>
					<Interactive.Div name="카드 · 기준 시각" style={{fontSize: 28, fontWeight: 700, opacity: 0.9}}>
						{w ? `${days.length}일 예보 · ${w.time} 기준` : ''}
					</Interactive.Div>
				</div>
				{days.length ? (
					<>
						<Interactive.Div name="예보 1" hidden={!days[0]} style={{}}>
							<DayRow d={days[0]} i={0} active={activeIndex === 0} lo={lo} hi={hi} />
						</Interactive.Div>
						<Interactive.Div name="예보 2" hidden={!days[1]} style={{}}>
							<DayRow d={days[1]} i={1} active={activeIndex === 1} lo={lo} hi={hi} />
						</Interactive.Div>
						<Interactive.Div name="예보 3" hidden={!days[2]} style={{}}>
							<DayRow d={days[2]} i={2} active={activeIndex === 2} lo={lo} hi={hi} />
						</Interactive.Div>
						<Interactive.Div name="예보 4" hidden={!days[3]} style={{}}>
							<DayRow d={days[3]} i={3} active={activeIndex === 3} lo={lo} hi={hi} />
						</Interactive.Div>
						<Interactive.Div name="예보 5" hidden={!days[4]} style={{}}>
							<DayRow d={days[4]} i={4} active={activeIndex === 4} lo={lo} hi={hi} />
						</Interactive.Div>
						<Interactive.Div name="예보 6" hidden={!days[5]} style={{}}>
							<DayRow d={days[5]} i={5} active={activeIndex === 5} lo={lo} hi={hi} />
						</Interactive.Div>
						<Interactive.Div name="카드 · 안내문" style={{marginTop: 14, padding: '0 18px', fontSize: 24, fontWeight: 700, opacity: 0.88, lineHeight: 1.45}}>
							{days.some((d) => d.partial) ? '* 예보가 일부 시간대만 있는 날 · ' : ''}3시간 단위 예보를 하루로 묶음
							{w && w.source === 'fallback' ? <div>위치를 확인하지 못해 서울시청 기준으로 보여 드려요</div> : null}
						</Interactive.Div>
					</>
				) : (
					<Interactive.Div name="카드 · 오류 안내" style={{padding: '20px 18px', fontSize: 48, fontWeight: 900, lineHeight: 1.4}}>
						날씨 정보를 불러오지 못했어요
						<div style={{fontSize: 34, fontWeight: 700, opacity: 0.9}}>{error}</div>
					</Interactive.Div>
				)}
			</Interactive.Div>
		</div>
	);
};

type Word = {text: string; start: number; end: number};

// 자막 단어 한 개: 강조(노란 박스) 여부만 프레임으로 계산하고,
// 글자 크기·색 같은 모양은 바깥 Interactive.Div의 style을 그대로 물려받는다
const CaptionWord: React.FC<{word?: Word; sceneStart: number}> = ({word, sceneStart}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	if (!word) return null;
	const t = sceneStart + frame / fps;
	const on = t >= word.start && t < word.end;
	const shown = t >= word.start - 0.05;
	const pop = spring({frame: frame - Math.round((word.start - sceneStart) * fps), fps, config: {damping: 12}, durationInFrames: 14});
	return (
		<span
			style={{
				display: 'inline-block',
				lineHeight: 1.25,
				borderRadius: 14,
				padding: '2px 12px',
				color: on ? C.ink : 'inherit',
				backgroundColor: on ? C.yellow : 'transparent',
				opacity: shown ? 1 : 0.35,
				scale: on ? interpolate(pop, [0, 1], [0.9, 1.08], {extrapolateRight: 'clamp'}) : 1,
				textShadow: on ? 'none' : '0 4px 16px rgba(0,0,0,.55)',
			}}
		>
			{word.text}
		</span>
	);
};

const dayName = (d: Day) => (d.label === '오늘' || d.label === '내일' ? d.label : `${d.weekday}요일`);

const tipFor = (w: OkWeather | null) => {
	if (!w || !w.days.length) return '잠시 후 다시 확인해요';
	const wet = w.days.filter((d) => ['Rain', 'Drizzle', 'Thunderstorm'].includes(d.main));
	if (wet.length) return `${wet.map(dayName).join('·')}\n우산 챙기세요 ☂`;
	const snowy = w.days.filter((d) => d.main === 'Snow');
	if (snowy.length) return `${snowy.map(dayName).join('·')} 눈 소식 ⛄\n미끄럼 조심하세요`;
	const cold = [...w.days].sort((a, b) => a.min - b.min)[0];
	return `가장 추운 날은 ${dayName(cold)} ${cold.min}°\n따뜻하게 입어요`;
};

const Payoff: React.FC<{text: string}> = ({text}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame, fps, config: {damping: 200}, durationInFrames: 18});
	return (
		<AbsoluteFill style={{background: `rgba(14,26,43,${0.35 * p})`, alignItems: 'center', justifyContent: 'center'}}>
			<div style={{opacity: p, translate: `0 ${interpolate(p, [0, 1], [60, 0])}px`}}>
				<Interactive.Div
					name="한 줄 정리"
					style={{
						fontSize: 92,
						fontWeight: 900,
						color: '#FFFFFF',
						textAlign: 'center',
						padding: '0 72px',
						lineHeight: 1.25,
						wordBreak: 'keep-all',
						whiteSpace: 'pre-line',
						textShadow: '0 4px 16px rgba(0,0,0,.35)',
					}}
				>
					{text}
				</Interactive.Div>
			</div>
		</AbsoluteFill>
	);
};

const CTA: React.FC<{text: string}> = ({text}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const enter = spring({frame, fps, config: {damping: 12}, durationInFrames: 18});
	const beat = spring({frame: frame % 30, fps, config: {damping: 10}, durationInFrames: 12});
	return (
		<AbsoluteFill style={{background: 'rgba(14,26,43,.35)', alignItems: 'center', justifyContent: 'center'}}>
			<div style={{scale: enter * (1 + 0.05 * (1 - beat))}}>
				<Interactive.Div
					name="CTA 버튼"
					style={{
						backgroundColor: '#FFD43B',
						color: '#0E1A2B',
						fontSize: 70,
						fontWeight: 900,
						padding: '30px 80px',
						borderRadius: 999,
						boxShadow: '0 20px 50px rgba(0,0,0,.3)',
					}}
				>
					{text}
				</Interactive.Div>
			</div>
		</AbsoluteFill>
	);
};

const ProgressFill: React.FC = () => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	return (
		<div
			style={{
				width: `${interpolate(frame, [0, durationInFrames - 1], [0, 100], {extrapolateRight: 'clamp', easing: Easing.linear})}%`,
				height: '100%',
				borderRadius: 10,
				background: '#FFD43B',
			}}
		/>
	);
};

// ── 전체 ──────────────────────────────────────────────
export const WeatherVideo: React.FC<WeatherVideoProps> = ({weather, cta}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const at = (sec: number) => Math.round(sec * fps);
	const w = weather && weather.ok ? weather : null;
	const error = weather && !weather.ok ? weather.error : weather === null ? '날씨 불러오는 중' : undefined;
	const nowKind = kindOf(w ? w.main : null, w ? w.night : false);

	// 3.4~11.6초 동안 하루씩 차례로 강조(카드 줄 + 아래 자막 + 캐릭터가 함께 바뀜)
	const days = w ? w.days : [];
	const span = days.length ? (11.6 - 3.4) / days.length : 1;
	const t = frame / fps;
	const activeIndex = days.length && t >= 3.4 && t < 11.6 ? Math.min(days.length - 1, Math.floor((t - 3.4) / span)) : -1;
	const words: Word[] = days.length
		? days.map((d, i) => ({text: d.label, start: 3.4 + i * span, end: 3.4 + (i + 1) * span - 0.08}))
		: [{text: '날씨를', start: 3.4, end: 6}, {text: '불러오지', start: 6, end: 8.6}, {text: '못했어요', start: 8.6, end: 11.6}];
	const charKind = activeIndex >= 0 ? kindOf(days[activeIndex].main, false) : nowKind;

	return (
		<>
			<AbsoluteFill style={{fontFamily, overflow: 'hidden'}}>
				<Interactive.Div name="하늘 배경" style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920}}>
					<Sky kind={nowKind} />
				</Interactive.Div>
				<Sequence from={0} durationInFrames={at(3)} name="① 후킹">
					<Hook w={w} error={error} />
				</Sequence>
				<Sequence from={at(3)} durationInFrames={at(9)} name="② 유리 카드 · 날짜별 예보 + 단어 자막">
					<WeekCard w={w} error={error} activeIndex={activeIndex} />
					<div
						style={{
							position: 'absolute',
							left: 0,
							right: 0,
							top: 1160,
							display: 'flex',
							flexWrap: 'wrap',
							justifyContent: 'center',
							gap: '10px 14px',
							padding: '0 72px',
						}}
					>
						<Interactive.Div name="자막 1" hidden={!words[0]} style={{fontSize: 62, fontWeight: 900, color: '#FFFFFF'}}>
							<CaptionWord word={words[0]} sceneStart={3} />
						</Interactive.Div>
						<Interactive.Div name="자막 2" hidden={!words[1]} style={{fontSize: 62, fontWeight: 900, color: '#FFFFFF'}}>
							<CaptionWord word={words[1]} sceneStart={3} />
						</Interactive.Div>
						<Interactive.Div name="자막 3" hidden={!words[2]} style={{fontSize: 62, fontWeight: 900, color: '#FFFFFF'}}>
							<CaptionWord word={words[2]} sceneStart={3} />
						</Interactive.Div>
						<Interactive.Div name="자막 4" hidden={!words[3]} style={{fontSize: 62, fontWeight: 900, color: '#FFFFFF'}}>
							<CaptionWord word={words[3]} sceneStart={3} />
						</Interactive.Div>
						<Interactive.Div name="자막 5" hidden={!words[4]} style={{fontSize: 62, fontWeight: 900, color: '#FFFFFF'}}>
							<CaptionWord word={words[4]} sceneStart={3} />
						</Interactive.Div>
						<Interactive.Div name="자막 6" hidden={!words[5]} style={{fontSize: 62, fontWeight: 900, color: '#FFFFFF'}}>
							<CaptionWord word={words[5]} sceneStart={3} />
						</Interactive.Div>
					</div>
				</Sequence>
				<Sequence from={at(12)} durationInFrames={at(1.5)} name="③ 한 줄 정리">
					<Payoff text={tipFor(w)} />
				</Sequence>
				<Sequence from={at(13.5)} durationInFrames={at(1.5)} name="④ CTA">
					<CTA text={cta} />
				</Sequence>
				<Interactive.Div
					name="진행 바"
					style={{position: 'absolute', top: 240, left: 72, width: 936, height: 10, borderRadius: 10, backgroundColor: 'rgba(255,255,255,.3)'}}
				>
					<ProgressFill />
				</Interactive.Div>
				<Interactive.Div
					name="출처"
					style={{position: 'absolute', top: 268, right: 72, fontSize: 26, fontWeight: 700, color: 'rgba(255,255,255,.9)', textShadow: '0 4px 16px rgba(0,0,0,.35)'}}
				>
					날씨 정보 · OpenWeather
				</Interactive.Div>
			</AbsoluteFill>
			<Sequence
				name="ReelsCaption"
				width={1080}
				height={1920}
				durationInFrames={450}
				style={{
					position: 'absolute',
					scale: 0.269,
					translate: '-394.7px 701.8px'
				}}
			>
				<ReelsCaption
					hookLines={['왜 이 영상,', '3초면 끝?']}
					hookHighlight="3초"
					words={[{
						text: '오늘의',
						start: 3.3,
						end: 5.6
					}, {
						text: '핵심은',
						start: 5.6,
						end: 7.9
					}, {
						text: '자막입니다',
						start: 7.9,
						end: 11
					}]}
					payoff="오늘의 핵심은 자막입니다"
					payoffHighlight="자막"
					cta="저장 · 팔로우"
					hookEnd={3}
					payoffStart={11}
					ctaStart={13}
				/>
			</Sequence>
			<CanvasImage
				src={staticFile('루네아로고.png')}
				style={{
					position: 'absolute',
					width: 1672,
					height: 941,
					translate: '-296px 737.3px',
					scale: 0.548
				}}
			/>
			{/* 맨 위층: 다른 요소에 가려지지 않게 마지막에 그린다 */}
			<Interactive.Div name="캐릭터" style={{position: 'absolute', left: 0, top: 1170, width: 1080, height: 460, overflow: 'hidden'}}>
				<Wanderer kind={charKind} />
			</Interactive.Div>
		</>
	);
};
