import { BasicCaptions } from './basic-captions.element';
import { Audio as Audio2 } from '@remotion/media';
import { ProductPromo as ProductPromoComposition } from '../../Product-Promo/src/ProductPromo';
import React from 'react';
import {
	AbsoluteFill,
	Audio,
	Img,
	random,
	staticFile,
	Easing,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
	Sequence,
	Interactive,
} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {loadFont} from '@remotion/google-fonts/NotoSerifKR';
import {loadFont as loadDisplay} from '@remotion/google-fonts/CormorantGaramond';
import {z} from 'zod';
import {grainDissolve} from '@/components/remocn/grain-dissolve';
import {GitHubStars} from '@/components/remocn/github-stars';
import {XFollowCard} from '@/components/remocn/x-follow-card';

// 시네마틱 톤: 본문은 한글 명조(Noto Serif KR), 영문 장식은 Cormorant Garamond 이탤릭
const {fontFamily} = loadFont('normal', {
	weights: ['300', '400', '500', '600'],
	subsets: ['korean', 'latin'],
	ignoreTooManyRequestsWarning: true,
});
const {fontFamily: display} = loadDisplay('italic', {weights: ['300', '400', '500'], subsets: ['latin']});
loadDisplay('normal', {weights: ['300', '400'], subsets: ['latin']});

export const productPromoSchema = z.object({
	productName: z.string(),
	points: z.array(z.string()).length(4),
	colors: z.array(z.string()).min(1),
	chartTitle: z.string(),
	chartNote: z.string(),
	chartUnit: z.string(),
	sales: z.array(z.object({name: z.string(), value: z.number().int().min(0)})).min(2).max(6),
	reviewTitle: z.string(),
	reviewNote: z.string(),
	reviewCount: z.number().int().min(0),
	rating: z.number().min(0).max(5),
	reviews: z.array(z.object({name: z.string(), stars: z.number().int().min(1).max(5), text: z.string(), date: z.string()})).min(1),
	listPrice: z.number().int().positive(),
	discount: z.number().min(0).max(100),
	salePrice: z.number().int().positive(),
	cta: z.string(),
	// 공식 계정 팔로우 카드(remocn X Follow Card). 실제 계정·사이트 주소로 바꿔 주세요.
	follow: z.object({
		name: z.string(),
		handle: z.string(),
		bio: z.string(),
		website: z.string(),
		location: z.string(),
	}),
	// 디테일컷 6장 설명(사진에 보이는 부분만)
	details: z.array(z.string()).length(6),
	// 자막(ms 단위). Studio에서 문구·시간을 바로 고칠 수 있다.
	// 내레이션 파일(public 폴더 안 이름)과 음량 0~1. 0이면 소리 없음.
	// 요약본 에이든: promo90-aiden-summary.mp3 · 자막 읽기 소희: promo90-sohee.mp3
	narrationFile: z.string(),
	narrationVolume: z.number().min(0).max(1),
	showCaptions: z.boolean(),
	captions: z.array(z.object({text: z.string(), startMs: z.number().min(0), endMs: z.number().min(0)})),
	showAdBadge: z.boolean(),
});

export type ProductPromoProps = z.infer<typeof productPromoSchema>;

// Scene lengths in frames (30 fps). Total = scenes − transitions = 2700 (90 s).
export const SCENES = {title: 250, point: 225, detail: 300, chart: 310, reviews: 270, hype: 200, discount: 280, follow: 210, cta: 280};
export const GRAIN = 40;
export const FADE = 20;
export const TOTAL_FRAMES =
	SCENES.title + SCENES.point * 4 + SCENES.detail + SCENES.chart + SCENES.reviews + SCENES.hype + SCENES.discount + SCENES.follow + SCENES.cta - GRAIN * 4 - FADE * 7;

// 시네마틱 톤(Symphony of Vines 무드): 깊은 흙빛 어둠 · 크림 글자 · 앤티크 골드 포인트 · 어스름 라벤더 보조
const C = {
	bg: '#100E0B',
	panel: '#1A1613',
	yellow: '#C8A46A', // 포인트(앤티크 골드)
	blue: '#6F5F86', // 보조(어스름 라벤더)
	sub: '#9A8C7A',
	ink: '#EFE6D6',
	line: '#2E2721',
};
const DARK = '#14110E';
const HAIR = '1px solid rgba(239,230,214,.28)';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

export const expectedSalePrice = (listPrice: number, discount: number) =>
	Math.round((listPrice * (1 - discount / 100)) / 10) * 10;

// 루네아 가방 배경 이미지(public/lunea-bag-scene.jpg, 16:9 연출컷). 원래 색(BAG_BASE)이 아니면 사진 결을 살린 채 그 색으로 물들인다.
export const BAG_BASE = '#CDBEEA';
const BAG_RATIO = 756 / 1344;
const Bag: React.FC<{color: string; size?: number; fill?: boolean; zoom?: number}> = ({color, size = 500, fill = false, zoom = 1}) => {
	const src = staticFile('lunea-bag-scene.jpg');
	const tinted = color.toLowerCase() !== BAG_BASE.toLowerCase();
	return (
		<div
			style={{
				position: fill ? 'absolute' : 'relative',
				inset: fill ? 0 : undefined,
				width: fill ? '100%' : size,
				height: fill ? '100%' : size * BAG_RATIO,
				borderRadius: fill ? 0 : size * 0.05,
				overflow: 'hidden',
				isolation: 'isolate',
				boxShadow: fill ? undefined : '0 26px 50px rgba(0,0,0,.25)',
			}}
		>
			<Img src={src} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', scale: String(zoom), }} />
			{/* 밝기는 그대로 두고 색만 바꾼다(color 블렌드) — 사진 질감이 살아 있는 자연스러운 색 변경 */}
			{tinted ? <div style={{position: 'absolute', inset: 0, backgroundColor: color, mixBlendMode: 'color', opacity: 0.62}} /> : null}
		</div>
	);
};

const Logo: React.FC<{width: number}> = ({width}) => (
	<Img src={staticFile('lunea-logo.png')} style={{width, height: width * (477 / 781)}} />
);

const Glow: React.FC<{size: number; opacity?: number}> = ({size, opacity = 1}) => (
	<div
		style={{
			position: 'absolute',
			width: size,
			height: size,
			borderRadius: '50%',
			background: 'radial-gradient(circle, rgba(200,164,106,.16) 0%, rgba(200,164,106,.05) 45%, transparent 70%)',
			opacity,
		}}
	/>
);

const Backdrop: React.FC = () => (
	<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #251E18 0%, #15120F 55%, #0A0908 100%)'}} />
);

// ① 타이틀 · Pack Up: 'Lunéa 데일리 백'이 타이핑되고, 제품명이 떨어져 상자에 담긴 뒤
// 뚜껑이 닫히고 테이프가 붙는다. 다시 열린 상자에서 가방 카드가 솟아오른다. (remocn Pack Up 데모를 보고 직접 만든 효과)
type Pt = [number, number];
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
const poly = (pts: Pt[]) => pts.map((q) => q.join(',')).join(' ');

// 상자 윗면 테두리(앞 꼭짓점 F 기준) — 등각 투영
const BOX = {F: [0, 0] as Pt, L: [-270, -112] as Pt, R: [270, -112] as Pt, B: [0, -224] as Pt, H: 300};
const BOX_C: Pt = [0, -112];

// 테두리 한 변에 붙은 날개: θ=0이면 안쪽으로 덮이고, 커질수록 위로 섰다가 바깥으로 젖혀진다
const flap = (a: Pt, b: Pt, theta: number) => {
	const mid = mul(add(a, b), 0.5);
	const inward = sub(BOX_C, mid);
	const len = Math.hypot(inward[0], inward[1]);
	const up: Pt = [0, -len * 0.95];
	const t = (theta * Math.PI) / 180;
	const d = add(mul(inward, Math.cos(t)), mul(up, Math.sin(t)));
	return poly([a, b, add(b, d), add(a, d)]);
};

const PackBox: React.FC<{layer: 'back' | 'front'; open: number[]; tape: number}> = ({layer, open, tape}) => {
	const {F, L, R, B, H} = BOX;
	const down = (q: Pt): Pt => [q[0], q[1] + H];
	// open: [뒤왼쪽, 뒤오른쪽, 앞왼쪽, 앞오른쪽] 날개 각도
	return (
		<svg width={800} height={700} viewBox="-400 -440 800 700" style={{position: 'absolute', left: -400, top: -440, overflow: 'visible'}}>
			{layer === 'back' ? (
				<>
					<polygon points={flap(L, B, open[0])} fill="#E4CDB2" />
					<polygon points={flap(B, R, open[1])} fill="#D9BE9F" />
					<polygon points={poly([L, B, R, F])} fill="#8E6B4E" />
					<polygon points={poly([L, B, [B[0], B[1] + 120], [L[0], L[1] + 120]])} fill="#A6815F" opacity={0.6} />
				</>
			) : (
				<>
					<polygon points={poly([L, F, down(F), down(L)])} fill="#E8D3BA" />
					<polygon points={poly([F, R, down(R), down(F)])} fill="#C59E78" />
					{/* 곰 로고 도장 */}
					<g transform="translate(-140 120) skewY(22.5) scale(1.1)" opacity={0.55}>
						<path d="M-34 6c-9 0-15-7-13-15 2-7 10-10 16-6 4-6 12-9 19-9s15 3 19 9c6-4 14-1 16 6 2 8-4 15-13 15 3 4 4 8 4 12 0 9-8 14-26 14s-26-5-26-14c0-4 1-8 4-12Z" fill="none" stroke="#9E83C6" strokeWidth={5} strokeLinejoin="round" />
					</g>
					<polygon points={flap(L, F, open[2])} fill="#F2E4D2" />
					<polygon points={flap(F, R, open[3])} fill="#E0C7AA" />
					{tape > 0 ? (
						<line x1={F[0] + (B[0] - F[0]) * 0} y1={F[1]} x2={F[0] + (B[0] - F[0]) * tape} y2={F[1] + (B[1] - F[1]) * tape} stroke="#B9825A" strokeWidth={46} strokeLinecap="butt" opacity={0.92} />
					) : null}
				</>
			)}
		</svg>
	);
};

const TitleScene: React.FC<ProductPromoProps> = ({productName, colors}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const brand = 'Lunéa ';
	const full = brand + productName;
	// 1) 타이핑(글자당 3프레임) + 깜빡이는 커서
	const typed = Math.min(full.length, Math.floor(frame / 3));
	const caretOn = frame < 52 && Math.floor(frame / 8) % 2 === 0;
	// 2) 갈라지기: 브랜드는 왼쪽으로 빠지고 제품명은 상자 위로 이동
	const split = interpolate(frame, [48, 72], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	// 3) 상자가 아래에서 솟아오름
	const rise = spring({frame: frame - 52, fps, config: {damping: 14, mass: 0.9}});
	// 4) 제품명이 상자 안으로 떨어짐
	const drop = interpolate(frame, [72, 94], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
	// 5) 날개 닫힘(뒤 → 앞) · 테이프 · 다시 열림
	const closeB = interpolate(frame, [92, 106], [125, 0], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const closeF = interpolate(frame, [100, 114], [125, 0], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const tape = interpolate(frame, [114, 126], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const reopen = interpolate(frame, [138, 150], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.4))});
	const openB = closeB + reopen * 125;
	const openF = closeF + reopen * 125;
	const tapeShown = frame < 136 ? tape : interpolate(frame, [136, 140], [1, 0], clamp);
	// 6) 가방 카드가 상자에서 솟아올라 가운데로
	const card = spring({frame: frame - 144, fps, config: {damping: 14}, durationInFrames: 40});
	const boxOut = interpolate(frame, [158, 188], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
	const squash = frame >= 126 && frame < 138 ? 1 - 0.04 * Math.sin(((frame - 126) / 12) * Math.PI) : 1;

	const boxX = 960;
	const boxY = 840 + interpolate(rise, [0, 1], [1100, 0]) + boxOut * 900;
	const wordX = interpolate(split, [0, 1], [0, 1]);
	const wordDropY = interpolate(drop, [0, 1], [0, 470]);

	// 가방 카드: 상자 안에서 솟아올라(앞 벽 뒤) 반쯤 나오면 맨 앞으로 올라와 가운데에 자리 잡는다
	const cardEl = (
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
					<div
						style={{
							position: 'relative',
							width: 800,
							height: 450,
							borderRadius: 4,
							overflow: 'hidden',
							border: HAIR,
							background: C.panel,
							boxShadow: '0 40px 100px rgba(0,0,0,.28)',
							opacity: interpolate(card, [0, 0.15], [0, 1], clamp),
							translate: `0 ${interpolate(card, [0, 1], [260, 0])}px`,
							scale: String(interpolate(card, [0, 1], [0.35, 1])),
						}}
					>
						<Bag color={colors[0]} fill zoom={interpolate(card, [0, 1], [1.15, 1.02])} />
					</div>
				</AbsoluteFill>
			
	);

	const typedBrand = full.slice(0, Math.min(typed, brand.length));
	const typedName = typed > brand.length ? full.slice(brand.length, typed) : '';
	const charStyle = (i: number): React.CSSProperties => {
		const age = frame - i * 3;
		return {color: age < 10 ? C.yellow : C.ink, opacity: interpolate(age, [0, 4], [0.2, 1], clamp)};
	};
	return (
		<AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
			<Backdrop />
			{/* 브랜드 글자: 왼쪽으로 빠져나간다 */}
			<div style={{position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center', fontSize: 130, fontWeight: 600, letterSpacing: -2, whiteSpace: 'pre'}}>
				<span style={{translate: `${interpolate(split, [0, 1], [0, -900])}px 0`, opacity: 1 - split}}>
					{typedBrand.split('').map((ch, i) => (
						<span key={i} style={charStyle(i)}>{ch}</span>
					))}
				</span>
				<span style={{opacity: 0}}>{split > 0 ? '' : typedName}</span>
				{caretOn ? <span style={{display: 'inline-block', width: 8, height: 130, background: C.yellow, marginLeft: 6, translate: '0 20px'}} /> : null}
			</div>
			{/* 상자 뒤쪽(안쪽) */}
			<div style={{position: 'absolute', left: boxX, top: boxY, scale: String(squash)}}>
				<PackBox layer="back" open={[openB, openB, openF, openF]} tape={tapeShown} />
			</div>
			{frame >= 144 && frame < 158 ? cardEl : null}
			{/* 제품명: 타이핑 → 상자 위로 → 기울며 상자 안으로 */}
			{drop < 1 ? (
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 300 + interpolate(split, [0, 1], [0, 30]) + wordDropY,
						display: 'flex',
						justifyContent: 'center',
						fontSize: 130,
						fontWeight: 600,
						letterSpacing: -2,
						whiteSpace: 'pre',
						translate: `${interpolate(wordX, [0, 1], [typedBrand.length * 38, 0])}px 0`,
						rotate: `${interpolate(drop, [0, 1], [interpolate(split, [0, 1], [0, -6]), 24])}deg`,
						scale: String(interpolate(drop, [0, 1], [1, 0.62])),
					}}
				>
					{typedName.split('').map((ch, i) => (
						<span key={i} style={charStyle(brand.length + i)}>{ch}</span>
					))}
				</div>
			) : null}
			{/* 상자 앞쪽(벽·날개·테이프) */}
			<div style={{position: 'absolute', left: boxX, top: boxY, scale: String(squash)}}>
				<PackBox layer="front" open={[openB, openB, openF, openF]} tape={tapeShown} />
			</div>
			{frame >= 158 ? cardEl : null}
		</AbsoluteFill>
	);
};

// 가방 관련 아이콘(직접 그린 SVG, 24×24 선 아이콘). 포인트 순서: 가격 · 컬러 · 내구성 · 수납
const ICON_PATHS: React.ReactNode[] = [
	// 가격표
	<>
		<path d="M3 12.2V4.8C3 3.8 3.8 3 4.8 3h7.4c.5 0 1 .2 1.3.5l7.5 7.5c.7.7.7 1.8 0 2.5l-7.4 7.4c-.7.7-1.8.7-2.5 0L3.5 13.5c-.3-.3-.5-.8-.5-1.3Z" />
		<circle cx="7.6" cy="7.6" r="1.6" />
		<path d="M10.5 15.5l5-5" />
	</>,
	// 팔레트
	<>
		<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.2 0-1 .8-1.8 1.8-1.8h2.1A4.3 4.3 0 0 0 21 10.7C21 6.4 17 3 12 3Z" />
		<circle cx="7.5" cy="11" r="1.2" />
		<circle cx="10" cy="7" r="1.2" />
		<circle cx="15" cy="7.4" r="1.2" />
	</>,
	// 방패 + 체크
	<>
		<path d="M12 3l7.5 2.8v5.6c0 4.7-3.2 8.2-7.5 9.6-4.3-1.4-7.5-4.9-7.5-9.6V5.8Z" />
		<path d="M8.6 12.2l2.4 2.4 4.6-4.8" />
	</>,
	// 쇼핑백 안의 물건들
	<>
		<path d="M5 8h14l-1.1 11.3c-.1 1-1 1.7-2 1.7H8.1c-1 0-1.9-.7-2-1.7Z" />
		<path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
		<path d="M9 13h6M9.8 16.5h4.4" />
	</>,
];

const BagIcon: React.FC<{index: number; size?: number; color?: string}> = ({index, size = 46, color = C.ink}) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
		{ICON_PATHS[index % ICON_PATHS.length]}
	</svg>
);

// 쇼핑백 아이콘(주문 버튼용)
const ShopBagIcon: React.FC<{size: number; color: string}> = ({size, color}) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
		<path d="M5 8h14l-1.1 11.3c-.1 1-1 1.7-2 1.7H8.1c-1 0-1.9-.7-2-1.7Z" />
		<path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
	</svg>
);

// 포인트 제목 앞 아이콘 배지: 튀어나오며 살짝 흔들린다
const PointIcon: React.FC<{index: number}> = ({index}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const pop = spring({frame: frame - Math.round(1.1 * fps), fps, config: {damping: 9}, durationInFrames: 24});
	return (
		<div
			style={{
				width: 104,
				height: 104,
				borderRadius: 30,
				background: C.yellow,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				boxShadow: '0 14px 34px rgba(185,130,90,.35)',
				scale: String(interpolate(pop, [0, 1], [0.4, 1])),
				rotate: `${interpolate(pop, [0, 1], [-25, 0])}deg`,
				flexShrink: 0,
			}}
		>
			<BagIcon index={index} size={62} color={DARK} />
		</div>
	);
};

// ②–⑤ 포인트: 루네아 화보 룩북. 왼쪽 큰 화보(천천히 확대) + 오른쪽 문구 + 화보 위 작은 상세 카드.
// 화보 배치: 포인트 1~3은 한 장씩, 포인트 4는 두 장(화보 4·5)을 겹쳐 보여 준다.
const LOOKS: number[][] = [[1], [2], [3], [4, 5]];

const Photo: React.FC<{n: number; width: number; height: number; delay: number; tilt?: number}> = ({n, width, height, delay, tilt = 0}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const enter = spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: 26});
	const zoom = interpolate(frame, [0, 290], [1.12, 1], {...clamp, easing: Easing.out(Easing.quad)});
	return (
		<div
			style={{
				width,
				height,
				borderRadius: 4,
				overflow: 'hidden',
				background: C.line,
				border: HAIR,
				boxShadow: '0 30px 70px rgba(0,0,0,.25)',
				opacity: enter,
				translate: `0 ${interpolate(enter, [0, 1], [40, 0])}px`,
				rotate: `${tilt}deg`,
			}}
		>
			<Img src={staticFile(`lunea-look${n}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', scale: String(zoom)}} />
		</div>
	);
};

const PointScene: React.FC<{index: number; text: string; visual: React.ReactNode}> = ({index, text, visual}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame: frame - Math.round(0.9 * fps), fps, config: {damping: 200}, durationInFrames: 20});
	const card = spring({frame: frame - Math.round(1.5 * fps), fps, config: {damping: 13}, durationInFrames: 30});
	const line = interpolate(frame, [Math.round(1.2 * fps), Math.round(2 * fps)], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const looks = LOOKS[index % LOOKS.length];
	return (
		<AbsoluteFill>
			<Backdrop />
			{/* 화보 */}
			<div style={{position: 'absolute', left: 150, top: 70, width: 760, height: 940}}>
				{looks.length === 1 ? (
					<div style={{position: 'absolute', left: 40, top: 0}}>
						<Photo n={looks[0]} width={680} height={907} delay={0} />
					</div>
				) : (
					<>
						<div style={{position: 'absolute', left: 0, top: 60}}>
							<Photo n={looks[0]} width={460} height={613} delay={0} tilt={-3} />
						</div>
						<div style={{position: 'absolute', left: 300, top: 250}}>
							<Photo n={looks[1]} width={460} height={613} delay={10} tilt={3} />
						</div>
					</>
				)}
			</div>
			{/* 문구 */}
			<div style={{position: 'absolute', left: 1010, top: 250, width: 880, opacity: p, translate: `${interpolate(p, [0, 1], [50, 0])}px 0`}}>
				<div style={{fontFamily: display, fontSize: 40, fontStyle: 'italic', color: C.yellow, letterSpacing: 4}}>
					Chapter {['I', 'II', 'III', 'IV'][index]} <span style={{color: C.sub, fontSize: 30}}>— POINT {String(index + 1).padStart(2, '0')} / 04</span>
				</div>
				<div style={{display: 'flex', alignItems: 'center', gap: 34, marginTop: 28}}>
					<PointIcon index={index} />
					<div style={{fontSize: 96, fontWeight: 300, whiteSpace: 'nowrap', color: C.ink, lineHeight: 1.1, letterSpacing: -1}}>{text}</div>
				</div>
				<div style={{marginTop: 40, height: 1, width: 620 * line, background: C.yellow}} />
				<div style={{marginTop: 22, fontFamily: display, fontStyle: 'italic', fontSize: 38, color: C.sub, letterSpacing: 1}}>Lunéa · Carry your little happiness</div>
			</div>
			{/* 상세 카드: 기존 포인트 그림을 작게 */}
			<div
				style={{
					position: 'absolute',
					left: 1010,
					top: 640,
					width: 640,
					height: 360,
					borderRadius: 4,
					border: HAIR,
					background: C.panel,
					boxShadow: '0 24px 60px rgba(0,0,0,.18)',
					overflow: 'hidden',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					opacity: interpolate(card, [0, 0.3], [0, 1], clamp),
					scale: String(interpolate(card, [0, 1], [0.85, 1])),
				}}
			>
				{visual}
			</div>
		</AbsoluteFill>
	);
};

const Float: React.FC<{children: React.ReactNode}> = ({children}) => {
	const frame = useCurrentFrame();
	return <div style={{translate: `0 ${Math.sin(frame / 22) * 10}px`}}>{children}</div>;
};

// 카드 안 공통: 이미지가 아주 천천히 확대된다(켄 번즈)
const useSlowZoom = () => {
	const frame = useCurrentFrame();
	return interpolate(frame, [0, 290], [1.1, 1], {...clamp, easing: Easing.out(Easing.quad)});
};

// 01 가격: 가방 손잡이 옆에 가격표가 매달려 흔들린다
const PriceVisual: React.FC<{color: string; salePrice: number}> = ({color, salePrice}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const zoom = useSlowZoom();
	const drop = spring({frame: frame - Math.round(1.9 * fps), fps, config: {damping: 9}});
	const swing = Math.sin(frame / 16) * 5 * interpolate(frame, [70, 220], [1, 0.4], clamp);
	return (
		<>
			<Bag color={color} fill zoom={zoom} />
			<div style={{position: 'absolute', left: 430, top: 40, transformOrigin: '50% 0', rotate: `${8 + swing}deg`, scale: String(drop), opacity: drop}}>
				<div style={{width: 3, height: 46, background: '#BFA98F', margin: '0 auto'}} />
				<div style={{background: C.yellow, color: DARK, fontSize: 34, fontWeight: 600, padding: '12px 20px', borderRadius: 14, whiteSpace: 'nowrap', boxShadow: '0 12px 26px rgba(0,0,0,.35)'}}>
					{won(salePrice)}
				</div>
			</div>
		</>
	);
};

// 02 컬러: 이미지 색이 부드럽게 바뀌고, 아래 견본이 지금 색을 가리킨다
const ColorVisual: React.FC<{colors: string[]}> = ({colors}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const zoom = useSlowZoom();
	const step = Math.round(1.2 * fps);
	const local = Math.max(0, frame - 30);
	const idx = Math.floor(local / step) % colors.length;
	const prev = (idx - 1 + colors.length) % colors.length;
	const mix = frame < 30 || local < step ? 1 : interpolate(local % step, [0, 10], [0, 1], clamp);
	return (
		<>
			<Bag color={colors[prev]} fill zoom={zoom} />
			<div style={{position: 'absolute', inset: 0, opacity: mix}}>
				<Bag color={colors[idx]} fill zoom={zoom} />
			</div>
			<div style={{position: 'absolute', left: '50%', bottom: 18, translate: '-50% 0', display: 'flex', gap: 14, padding: '10px 16px', borderRadius: 999, background: 'rgba(16,14,11,.72)', boxShadow: '0 6px 16px rgba(0,0,0,.15)'}}>
				{colors.map((c, i) => (
					<div key={i} style={{width: 34, height: 34, borderRadius: 17, background: i === 0 ? c : `color-mix(in srgb, ${c} 62%, ${BAG_BASE})`, border: i === idx ? `5px solid ${C.yellow}` : `5px solid ${C.line}`, scale: i === idx ? '1.15' : '1'}} />
				))}
			</div>
		</>
	);
};

// 03 내구성: 카드가 한 번 '툭' 눌렸다 돌아오고, 방패 배지가 찍힌다
const DurableVisual: React.FC<{color: string}> = ({color}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const zoom = useSlowZoom();
	const cycle = Math.round(2.4 * fps);
	const local = Math.max(0, frame - 40) % cycle;
	const hit = spring({frame: local, fps, config: {damping: 8, mass: 0.6}});
	const shield = spring({frame: frame - Math.round(1.4 * fps), fps, config: {damping: 10}});
	return (
		<>
			<div style={{position: 'absolute', inset: 0, scale: String(interpolate(hit, [0, 0.5, 1], [1, 0.97, 1]))}}>
				<Bag color={color} fill zoom={zoom} />
			</div>
			<div style={{position: 'absolute', right: 22, top: 18, scale: String(shield), opacity: shield}}>
				<svg width="96" height="110" viewBox="0 0 120 140">
					<path d="M60 6 L110 24 V66 C110 100 88 122 60 134 C32 122 10 100 10 66 V24 Z" fill={C.yellow} stroke={DARK} strokeWidth="8" />
					<path d="M38 70 l15 15 l30 -32" fill="none" stroke={DARK} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
				</svg>
			</div>
		</>
	);
};

// 04 수납: 소지품이 위에서 떨어져 가방 입구로 쏙 들어간다
const StorageVisual: React.FC<{color: string}> = ({color}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const zoom = useSlowZoom();
	const items = [
		{w: 54, h: 74, c: '#EFE6D6', x: -60, r: -10},
		{w: 34, h: 86, c: '#E8A87C', x: -10, r: 8},
		{w: 70, h: 46, c: '#B9825A', x: 40, r: -6},
		{w: 48, h: 48, c: '#C9B8E8', x: 85, r: 12},
	];
	// 가방 입구 위치(카드 기준): 이미지 속 가방 뚜껑 근처
	const mouthX = 420;
	const mouthY = 140;
	return (
		<>
			<Bag color={color} fill zoom={zoom} />
			{items.map((it, i) => {
				const t = interpolate(frame - Math.round((1.9 + i * 0.9) * fps), [0, 26], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
				const y = interpolate(t, [0, 1], [-30, mouthY]);
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: mouthX + it.x - it.w / 2,
							top: y - it.h / 2,
							width: it.w,
							height: it.h,
							background: it.c,
							borderRadius: 10,
							rotate: `${it.r}deg`,
							scale: String(interpolate(t, [0.75, 1], [1, 0.3], clamp)),
							opacity: interpolate(t, [0, 0.1, 0.85, 1], [0, 1, 1, 0], clamp),
							boxShadow: '0 6px 14px rgba(0,0,0,.3)',
						}}
					/>
				);
			})}
		</>
	);
};

// ⑥ Best sellers chart: bars grow, numbers drop in with a bounce.
const ChartScene: React.FC<ProductPromoProps> = ({chartTitle, chartNote, chartUnit, sales, productName}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const rows = [...sales].sort((a, b) => b.value - a.value);
	const max = Math.max(...rows.map((r) => r.value));
	const head = spring({frame, fps, config: {damping: 200}, durationInFrames: 20});
	const plotL = 260;
	const plotW = 1400;
	const plotB = 880;
	const plotH = 520;
	const slotW = plotW / rows.length;
	const barW = Math.min(190, slotW / 1.6);
	return (
		<AbsoluteFill>
			<Backdrop />
			<div style={{position: 'absolute', top: 80, left: 170, opacity: head}}>
				<div style={{fontSize: 76, fontWeight: 600}}>{chartTitle}</div>
				<div style={{fontSize: 30, fontWeight: 400, color: C.sub, marginTop: 8}}>{chartNote}</div>
			</div>
			<div style={{position: 'absolute', left: plotL, width: plotW, top: plotB, height: 3, background: C.sub}} />
			{rows.map((r, i) => {
				const delay = Math.round(1 * fps) + i * 8;
				const grow = spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: Math.round(1.1 * fps)});
				const g = Math.min(1, Math.max(0, grow));
				const h = (r.value / max) * plotH * g;
				const cx = plotL + slotW * (i + 0.5);
				const hi = r.name === productName;
				// Number drops in with a bouncy spring once its bar has grown; the top seller re-bounces every 3 s.
				const landAt = delay + Math.round(0.9 * fps);
				const land = spring({frame: frame - landAt, fps, config: {damping: 6, mass: 0.7, stiffness: 140}});
				const again = hi && frame > landAt + 60 ? spring({frame: (frame - landAt - 60) % 90, fps, config: {damping: 7, stiffness: 180}, durationInFrames: 30}) : 1;
				const hop = hi && frame > landAt + 60 ? interpolate(again, [0, 1], [-34, 0]) : 0;
				const count = interpolate(frame, [landAt - 10, landAt + 14], [0, r.value], {...clamp, easing: Easing.out(Easing.cubic)});
				return (
					<React.Fragment key={r.name}>
						<div style={{position: 'absolute', left: cx - barW / 2, width: barW, top: plotB - h, height: h, background: hi ? C.yellow : C.blue, borderRadius: '14px 14px 0 0'}} />
						<div
							style={{
								position: 'absolute',
								left: cx - 160,
								width: 320,
								top: plotB - (r.value / max) * plotH - 82,
								textAlign: 'center',
								fontSize: hi ? 58 : 48,
								fontWeight: 600,
								color: hi ? C.yellow : C.ink,
								fontVariantNumeric: 'tabular-nums',
								opacity: interpolate(land, [0, 0.2], [0, 1], clamp),
								translate: `0 ${interpolate(land, [0, 1], [-140, 0]) + hop}px`,
								scale: String(interpolate(land, [0, 1], [0.6, 1])),
							}}
						>
							{Math.round(count).toLocaleString('ko-KR')}
							<span style={{fontSize: 28, marginLeft: 6}}>{chartUnit}</span>
						</div>
						<div style={{position: 'absolute', left: cx - 160, width: 320, top: plotB + 22, textAlign: 'center', fontSize: 32, fontWeight: 400, color: hi ? C.yellow : C.sub, wordBreak: 'keep-all'}}>
							{r.name}
						</div>
					</React.Fragment>
				);
			})}
		</AbsoluteFill>
	);
};

const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

// ⑦ Reviews: remocn GitHub Stars, re-skinned as a review counter + scrolling review list.
const ReviewScene: React.FC<ProductPromoProps> = ({reviewTitle, reviewNote, reviewCount, rating, reviews, productName}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const head = spring({frame: frame - 6, fps, config: {damping: 200}, durationInFrames: 20});
	const badge = spring({frame: frame - Math.round(0.6 * fps), fps, config: {damping: 9}});
	return (
		<AbsoluteFill style={{background: C.bg}}>
			<GitHubStars
				repo={`${productName} · 리뷰 ${reviewCount.toLocaleString('ko-KR')}개`}
				repoAvatarUrl=""
				totalStars={reviewCount}
				theme="dark"
				accentColor={C.yellow}
				orientation="horizontal"
				stargazers={reviews.map((r) => ({login: `${r.name}  ${starText(r.stars)}  ${r.text}`, avatarUrl: '', starredAt: r.date}))}
			/>
			<div style={{position: 'absolute', left: 120, top: 92, opacity: head, translate: `0 ${interpolate(head, [0, 1], [-20, 0])}px`}}>
				<div style={{fontSize: 54, fontWeight: 600}}>{reviewTitle}</div>
				<div style={{display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 10, scale: String(interpolate(badge, [0, 1], [0.7, 1])), transformOrigin: '0 50%', opacity: interpolate(badge, [0, 0.3], [0, 1], clamp)}}>
					<span style={{fontSize: 46, color: C.yellow}}>★</span>
					<span style={{fontSize: 64, fontWeight: 600, color: C.yellow}}>{rating.toFixed(1)}</span>
					<span style={{fontSize: 34, fontWeight: 400, color: C.sub}}>/ 5.0</span>
				</div>
			</div>
			<div style={{position: 'absolute', left: 120, bottom: 70, fontSize: 24, fontWeight: 400, color: C.sub, opacity: head}}>{reviewNote}</div>
		</AbsoluteFill>
	);
};

// 꽃가루(Confetti): 정해진 시드로 매 프레임 같은 모양이 나온다. 두 군데에서 위로 터졌다가 중력으로 떨어진다.
const CONFETTI_COLORS = ['#C8A46A', '#E3C894', '#9C7448', '#EFE6D6', '#8E7AAE', '#B9A3D6'];
const Confetti: React.FC<{start: number; x: number; y: number; count?: number; seed: string}> = ({start, x, y, count = 90, seed}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = (frame - start) / fps;
	if (t < 0 || t > 4) return null;
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{new Array(count).fill(0).map((_, i) => {
				const r = (k: string) => random(`${seed}-${i}-${k}`);
				const ang = (-90 + (r('a') - 0.5) * 150) * (Math.PI / 180);
				const speed = 900 + r('s') * 1100;
				const drag = 1.6;
				const k = (1 - Math.exp(-drag * t)) / drag;
				const px = x + Math.cos(ang) * speed * k + Math.sin(t * (3 + r('w') * 4) + i) * 30;
				const py = y + Math.sin(ang) * speed * k + 520 * t * t;
				const w = 14 + r('w2') * 16;
				const round = r('shape') < 0.3;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: px,
							top: py,
							width: w,
							height: round ? w : w * 0.45,
							borderRadius: round ? '50%' : 3,
							background: CONFETTI_COLORS[Math.floor(r('c') * CONFETTI_COLORS.length)],
							rotate: `${(r('r') * 360 + t * (300 + r('rs') * 500)) % 360}deg`,
							scale: `1 ${Math.cos(t * (6 + r('f') * 6)).toFixed(3)}`,
							opacity: interpolate(t, [2.8, 4], [1, 0], clamp),
							boxShadow: '0 2px 4px rgba(0,0,0,.15)',
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};

// ⑦-2 Hype Reel: 휴대폰 속 릴스(화보 5장 컷 편집)가 확대된 상태에서 빠져나오고, 주변에 반응이 튀어나온다.
// remocn Hype Reel 데모를 보고 직접 만든 효과. 조회수·댓글은 예시라고 화면에 밝힌다.
const REACTIONS = [
	{x: 20, y: -230, text: '색감 너무 예뻐요 💜', who: '지', side: 'left'},
	{x: 10, y: -120, text: '어디서 사요?', who: '민', side: 'right'},
	{x: 70, y: 40, text: '데일리로 딱이네요', who: '서', side: 'left'},
	{x: 50, y: 150, text: '이거 찜 ♡', who: '하', side: 'right'},
	{x: 0, y: 270, text: '수납 넉넉해 보여요', who: '윤', side: 'left'},
] as const;
const HEARTS = [
	{x: -300, y: -330},
	{x: 360, y: -300},
	{x: 420, y: 330},
	{x: -520, y: -60},
];

const HypeReelScene: React.FC<ProductPromoProps> = ({follow, productName, discount}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	// 카메라: 휴대폰 화면에 바짝 붙어 있다가 빠져나온다
	const pull = spring({frame, fps, config: {damping: 200}, durationInFrames: 34});
	const camScale = interpolate(pull, [0, 1], [2.7, 1]);
	const camY = interpolate(pull, [0, 1], [-160, 0]);
	// 휴대폰 속 릴스: 화보 5장을 18프레임마다 컷
	const cut = Math.floor(frame / 18) % 5;
	const local = frame % 18;
	const kb = interpolate(local, [0, 18], [1.12, 1.02]);
	const flash = interpolate(local, [0, 3], [0.35, 0], clamp);
	// 조회수(예시): 빠르게 올라간다
	const views = Math.round(interpolate(frame, [0, 150], [0, 128000], {...clamp, easing: Easing.out(Easing.cubic)}));
	const viewsText = views >= 10000 ? `${(views / 10000).toFixed(1)}만` : views.toLocaleString('ko-KR');
	const W = 420;
	const H = 860;
	return (
		<AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #4A3427 0%, #2A1E18 60%, #1C1410 100%)', overflow: 'hidden'}}>
			<AbsoluteFill style={{scale: String(camScale), translate: `0 ${camY}px`}}>
				{/* 휴대폰 */}
				<div style={{position: 'absolute', left: 960 - W / 2, top: 540 - H / 2, width: W, height: H, borderRadius: 58, background: '#0F0B09', padding: 12, boxShadow: '0 0 0 3px #6B5446, 0 40px 120px rgba(0,0,0,.6), 0 0 120px rgba(185,130,90,.25)'}}>
					<div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 46, overflow: 'hidden', background: '#000'}}>
						<Img src={staticFile(`lunea-look${cut + 1}.jpg`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', scale: String(kb)}} />
						<AbsoluteFill style={{background: '#FFFBF6', opacity: flash}} />
						<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 70%, rgba(0,0,0,.6) 100%)'}} />
						{/* 상단: 계정 + 캡션 */}
						<div style={{position: 'absolute', left: 22, right: 22, top: 26, color: '#fff'}}>
							<div style={{display: 'flex', alignItems: 'center', gap: 10}}>
								<Img src={staticFile('lunea-avatar.png')} style={{width: 40, height: 40, borderRadius: 20}} />
								<div style={{fontSize: 20, fontWeight: 600}}>{follow.name}</div>
							</div>
							<div style={{fontSize: 20, fontWeight: 400, marginTop: 10, lineHeight: 1.35}}>
								{productName} {discount}% 할인 중 ♡
							</div>
						</div>
						{/* 하단: 조회수 */}
						<div style={{position: 'absolute', left: 22, bottom: 24, display: 'flex', alignItems: 'center', gap: 8, color: '#fff', fontSize: 28, fontWeight: 600, fontVariantNumeric: 'tabular-nums'}}>
							<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
							{viewsText}
						</div>
					</div>
				</div>
				{/* 반응: 하트와 댓글 말풍선이 차례로 튀어나와 살짝 떠다닌다 */}
				{HEARTS.map((h, i) => {
					const pop = spring({frame: frame - 40 - i * 7, fps, config: {damping: 9}});
					return (
						<div key={`h${i}`} style={{position: 'absolute', left: 960 + h.x - 26, top: 540 + h.y - 26 + Math.sin((frame + i * 20) / 18) * 8, width: 52, height: 52, borderRadius: 26, background: '#3A2A22', display: 'flex', alignItems: 'center', justifyContent: 'center', scale: String(pop), opacity: pop}}>
							<svg width="28" height="28" viewBox="0 0 24 24" fill="#E8697A"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.1 3.3 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.6 0 6.1 3.6 4.5 7.3C19.5 16.4 12 21 12 21Z" /></svg>
						</div>
					);
				})}
				{REACTIONS.map((r, i) => {
					const pop = spring({frame: frame - 34 - i * 9, fps, config: {damping: 11}});
					const left = r.side === 'left';
					return (
						<div
							key={`r${i}`}
							style={{
								position: 'absolute',
								// 휴대폰 가장자리에서 40px 이상 떨어지게: 왼쪽은 오른쪽 끝을, 오른쪽은 왼쪽 끝을 맞춘다
								...(left ? {right: 1920 - (960 - W / 2 - 40 - r.x)} : {left: 960 + W / 2 + 40 + r.x}),
								top: 540 + r.y - 28 + Math.sin((frame + i * 33) / 22) * 6,
								display: 'flex',
								flexDirection: left ? 'row' : 'row-reverse',
								alignItems: 'center',
								gap: 12,
								scale: String(pop),
								opacity: pop,
								transformOrigin: left ? '100% 50%' : '0% 50%',
							}}
						>
							<div style={{width: 56, height: 56, borderRadius: 28, background: '#E9D9C6', color: DARK, fontSize: 24, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid #FFFBF6'}}>{r.who}</div>
							<div style={{background: i % 2 === 0 ? C.yellow : C.ink, color: DARK, fontSize: 26, fontWeight: 500, padding: '12px 20px', borderRadius: 22, whiteSpace: 'nowrap', boxShadow: '0 10px 24px rgba(0,0,0,.35)'}}>{r.text}</div>
						</div>
					);
				})}
			</AbsoluteFill>
			<div style={{position: 'absolute', left: 40, bottom: 28, fontSize: 22, fontWeight: 400, color: 'rgba(255,251,246,.6)'}}>예시 화면 · 실제 조회수·댓글이 아닙니다</div>
		</AbsoluteFill>
	);
};

// ⑦ Discount
const DiscountScene: React.FC<ProductPromoProps> = ({discount, listPrice, salePrice}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const d = Math.round(interpolate(frame, [10, 10 + Math.round(1.2 * fps)], [0, discount], {...clamp, easing: Easing.out(Easing.cubic)}));
	const pop = spring({frame: frame - 10, fps, config: {damping: 10}});
	const sale = spring({frame: frame - Math.round(1.8 * fps), fps, config: {damping: 11}});
	return (
		<AbsoluteFill>
			<Backdrop />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
				<Glow size={1300} />
				<div style={{fontSize: 280, fontWeight: 600, color: C.yellow, lineHeight: 1, scale: String(interpolate(pop, [0, 1], [0.7, 1], clamp))}}>
					{d}
					<span style={{fontSize: 140}}>%</span>
					<span style={{fontSize: 140, marginLeft: 30}}>OFF</span>
				</div>
				<div style={{marginTop: 44, display: 'flex', alignItems: 'baseline', gap: 48}}>
					<span style={{fontSize: 68, fontWeight: 400, color: C.sub, textDecoration: 'line-through', textDecorationThickness: 5}}>{won(listPrice)}</span>
					<span style={{fontSize: 190, fontWeight: 600, lineHeight: 1, display: 'inline-block', opacity: interpolate(sale, [0, 0.3], [0, 1], clamp), scale: String(interpolate(sale, [0, 1], [0.6, 1]))}}>
						{won(salePrice)}
					</span>
				</div>
			</AbsoluteFill>
			{/* 할인율 숫자가 다 올라가면 양옆에서, 판매가가 나오면 가운데에서 꽃가루 */}
			<Confetti start={10 + Math.round(1.2 * fps)} x={420} y={760} seed="left" />
			<Confetti start={10 + Math.round(1.2 * fps)} x={1500} y={760} seed="right" />
			<Confetti start={Math.round(1.8 * fps)} x={960} y={900} count={70} seed="center" />
		</AbsoluteFill>
	);
};

// ⑨ 공식 계정: remocn X Follow Card. 커서가 와서 팔로우 버튼을 누른다.
const FollowScene: React.FC<ProductPromoProps> = ({follow, productName, discount, salePrice}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const head = spring({frame: frame - 4, fps, config: {damping: 200}, durationInFrames: 20});
	return (
		<AbsoluteFill>
			<Backdrop />
			<div style={{position: 'absolute', top: 70, width: '100%', textAlign: 'center', opacity: head, translate: `0 ${interpolate(head, [0, 1], [-16, 0])}px`}}>
				<div style={{fontFamily: display, fontStyle: 'italic', fontSize: 44, color: C.yellow, letterSpacing: 3}}>The Official</div>
				<div style={{fontSize: 64, fontWeight: 600, marginTop: 6}}>공식 계정 팔로우하고 소식 받기</div>
			</div>
			<AbsoluteFill style={{scale: '0.8', translate: '0 95px'}}>
				<XFollowCard
					name={follow.name}
					handle={follow.handle}
					bio={follow.bio}
					avatarUrl={staticFile('lunea-avatar.png')}
					coverUrl={staticFile('lunea-bag-scene.jpg')}
					location={follow.location}
					website={follow.website}
					joined=""
					verified={false}
					post={`${productName} ${discount}% 할인 중 · ${won(salePrice)} ♡ 지금 만나 보세요`}
					accentColor={C.yellow}
					orientation="horizontal"
					dark
				/>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

// ⑧ CTA
const CtaScene: React.FC<ProductPromoProps> = ({cta, productName, salePrice, colors}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const enter = spring({frame, fps, config: {damping: 14}, durationInFrames: 20});
	const btn = spring({frame: frame - 12, fps, config: {damping: 12}, durationInFrames: 20});
	const pulse = frame > 32 ? 1 + 0.04 * Math.sin(((frame % 24) / 24) * Math.PI * 2) : 1;
	const arrow = 8 * Math.sin(((frame % 24) / 24) * Math.PI * 2);
	return (
		<AbsoluteFill>
			<Backdrop />
			<AbsoluteFill style={{alignItems: 'center'}}>
				<div style={{position: 'absolute', top: 110, display: 'flex', alignItems: 'center', gap: 56, opacity: enter}}>
					<Float>
						<Bag color={colors[0]} size={560} />
					</Float>
					<div>
						<div style={{fontSize: 104, fontWeight: 600}}>{productName}</div>
						<div style={{fontSize: 76, fontWeight: 600, color: C.yellow, marginTop: 6}}>{won(salePrice)}</div>
					</div>
				</div>
				<div
					style={{
						position: 'absolute',
						top: 770,
						minHeight: 120,
						display: 'flex',
						alignItems: 'center',
						gap: 22,
						background: C.yellow,
						color: DARK,
						fontSize: 64,
						fontWeight: 600,
						padding: '0 84px',
						borderRadius: 999,
						boxShadow: '0 20px 50px rgba(185,130,90,.35)',
						scale: String(interpolate(btn, [0, 1], [0.8, 1]) * pulse),
						opacity: btn,
					}}
				>
					<ShopBagIcon size={64} color={DARK} />
					{cta}
					<span style={{display: 'inline-block', translate: `${arrow}px 0`}}>→</span>
				</div>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

// ⑥ 디테일 · The Details — 디테일컷 6장이 아래에서 위로 걷히듯 차례로 드러나고(마스크 리빌),
// 오른쪽에 큰 숫자와 영문 이탤릭 제목 · 한글 설명이 함께 바뀐다. (Symphony of Vines 무드의 챕터 연출)
const DETAIL_EN = ['The Clasp', 'The Handle', 'The Hook', 'The Interior', 'The Base', 'The Back'];
const DetailScene: React.FC<ProductPromoProps> = ({details}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const INTRO = 50;
	const CUT = 42;
	const idx = Math.max(0, Math.min(5, Math.floor((frame - INTRO) / CUT)));
	const local = frame - INTRO - idx * CUT;
	const intro = interpolate(frame, [0, 22, INTRO - 8, INTRO + 6], [0, 1, 1, 0], clamp);
	const panelIn = interpolate(frame, [INTRO - 14, INTRO + 4], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const txt = frame < INTRO ? 0 : interpolate(local, [8, 20, CUT - 6, CUT], [0, 1, 1, idx === 5 ? 1 : 0], clamp);
	return (
		<AbsoluteFill style={{background: C.bg}}>
			<Backdrop />
			{/* 인트로: 'The' / 'Details' */}
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', opacity: intro}}>
				<div style={{fontFamily: display, fontStyle: 'italic', fontSize: 56, color: C.sub, letterSpacing: 2}}>The</div>
				<div style={{fontFamily: display, fontWeight: 300, fontSize: 210, lineHeight: 0.9, color: C.ink, letterSpacing: interpolate(frame, [0, INTRO], [18, 4], clamp)}}>Details</div>
				<div style={{marginTop: 26, fontSize: 34, fontWeight: 300, color: C.yellow, letterSpacing: 8}}>가까이에서 본 데일리 백</div>
			</AbsoluteFill>
			{/* 사진 패널: 왼쪽 세로 프레임, 컷마다 아래에서 위로 걷히며 다음 사진이 드러난다 */}
			<div style={{position: 'absolute', left: 140, top: 60, width: 720, height: 960, overflow: 'hidden', border: HAIR, opacity: panelIn, clipPath: `inset(${(1 - panelIn) * 50}% 0 ${(1 - panelIn) * 50}% 0)`}}>
				{new Array(6).fill(0).map((_, i) => {
					const start = INTRO + i * CUT;
					const reveal = i === 0 ? 1 : interpolate(frame, [start - 4, start + 12], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
					if (frame < start - 4 && i > 0) return null;
					const zoom = interpolate(frame, [start - 4, start + CUT + 30], [1.16, 1.02], clamp);
					return (
						<div key={i} style={{position: 'absolute', inset: 0, clipPath: `inset(${(1 - reveal) * 100}% 0 0 0)`}}>
							<Img src={staticFile(`lunea-detail${i + 1}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', scale: String(zoom), filter: 'sepia(.14) contrast(1.06) brightness(.86)'}} />
						</div>
					);
				})}
				<AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(16,14,11,0) 60%, rgba(16,14,11,.45) 100%)'}} />
			</div>
			{/* 진행 눈금 */}
			<div style={{position: 'absolute', left: 140, top: 1036, width: 720, display: 'flex', gap: 10, opacity: panelIn}}>
				{new Array(6).fill(0).map((_, i) => (
					<div key={i} style={{flex: 1, height: 2, background: i <= idx ? C.yellow : 'rgba(239,230,214,.18)'}} />
				))}
			</div>
			{/* 텍스트 */}
			<div style={{position: 'absolute', left: 1000, top: 250, width: 820, opacity: txt, translate: `0 ${interpolate(txt, [0, 1], [24, 0])}px`}}>
				<div style={{fontFamily: display, fontWeight: 300, fontSize: 220, lineHeight: 0.85, color: C.yellow}}>{String(idx + 1).padStart(2, '0')}</div>
				<div style={{marginTop: 30, fontFamily: display, fontStyle: 'italic', fontSize: 76, color: C.ink}}>{DETAIL_EN[idx]}</div>
				<div style={{marginTop: 26, height: 1, width: 380, background: 'rgba(239,230,214,.35)'}} />
				<div style={{marginTop: 26, fontSize: 52, fontWeight: 300, color: C.ink, letterSpacing: -0.5}}>{details[idx]}</div>
			</div>
		</AbsoluteFill>
	);
};

// 영화 같은 질감: 움직이는 필름 그레인 + 비네팅 + 얇은 챕터 표시(HUD)
const SCENE_LIST: {name: string; dur: number; tr: number}[] = [
	{name: 'Prologue', dur: SCENES.title, tr: 0},
	{name: 'Chapter I', dur: SCENES.point, tr: GRAIN},
	{name: 'Chapter II', dur: SCENES.point, tr: GRAIN},
	{name: 'Chapter III', dur: SCENES.point, tr: GRAIN},
	{name: 'Chapter IV', dur: SCENES.point, tr: GRAIN},
	{name: 'The Details', dur: SCENES.detail, tr: FADE},
	{name: 'Best Sellers', dur: SCENES.chart, tr: FADE},
	{name: 'Voices', dur: SCENES.reviews, tr: FADE},
	{name: 'The Reel', dur: SCENES.hype, tr: FADE},
	{name: 'The Offer', dur: SCENES.discount, tr: FADE},
	{name: 'Follow', dur: SCENES.follow, tr: FADE},
	{name: 'Epilogue', dur: SCENES.cta, tr: FADE},
];
const SCENE_STARTS = SCENE_LIST.reduce<number[]>((acc, s, i) => [...acc, i === 0 ? 0 : acc[i - 1] + SCENE_LIST[i - 1].dur - s.tr], []);

const CinemaOverlay: React.FC = () => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	let cur = 0;
	SCENE_STARTS.forEach((st, i) => {
		if (frame >= st + SCENE_LIST[i].tr / 2) cur = i;
	});
	const fadeIn = interpolate(frame, [0, 20], [0, 1], clamp);
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.55) 100%)'}} />
			{/* 미리 만든 노이즈 타일을 매 프레임 다른 위치로 옮겨 그레인처럼 보이게 한다(매 프레임 계산하는 필터보다 훨씬 빠름) */}
			<AbsoluteFill
				style={{
					opacity: 0.07,
					mixBlendMode: 'screen',
					backgroundImage: `url(${staticFile('film-grain.png')})`,
					backgroundRepeat: 'repeat',
					backgroundSize: '256px 256px',
					backgroundPosition: `${Math.floor(random(`gx${frame % 12}`) * 256)}px ${Math.floor(random(`gy${frame % 12}`) * 256)}px`,
				}}
			/>
			<div style={{position: 'absolute', left: 56, top: 40, fontFamily: display, fontSize: 30, letterSpacing: 12, color: 'rgba(239,230,214,.7)', opacity: fadeIn}}>LUNÉA</div>
			<div style={{position: 'absolute', right: 56, bottom: 40, display: 'flex', flexDirection: 'row-reverse', alignItems: 'center', gap: 18, fontFamily: display, fontStyle: 'italic', fontSize: 28, color: 'rgba(239,230,214,.62)', opacity: fadeIn}}>
				<span style={{fontStyle: 'normal', letterSpacing: 3}}>{String(cur + 1).padStart(2, '0')} / {String(SCENE_LIST.length).padStart(2, '0')}</span>
				<span style={{width: 160, height: 1, background: 'rgba(239,230,214,.2)', position: 'relative'}}>
					<span style={{position: 'absolute', left: 0, top: 0, height: 1, width: 160 * (frame / durationInFrames), background: C.yellow}} />
				</span>
				<span>{SCENE_LIST[cur].name}</span>
			</div>
		</AbsoluteFill>
	);
};

// 자막: 화면 아래 가운데, 영화 자막처럼 명조체 크림색. 앞뒤 0.2초 페이드.
const Subtitles: React.FC<{captions: ProductPromoProps['captions']}> = ({captions}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const ms = (frame / fps) * 1000;
	const cur = captions.find((c) => ms >= c.startMs && ms < c.endMs);
	if (!cur) return null;
	const op = Math.min(interpolate(ms, [cur.startMs, cur.startMs + 200], [0, 1], clamp), interpolate(ms, [cur.endMs - 200, cur.endMs], [1, 0], clamp));
	return (
		<div style={{position: 'absolute', left: 0, right: 0, bottom: 104, display: 'flex', justifyContent: 'center', pointerEvents: 'none', opacity: op}}>
			<div style={{maxWidth: 1400, padding: '10px 34px', borderRadius: 6, background: 'rgba(10,9,8,.55)', color: '#EFE6D6', fontSize: 46, fontWeight: 400, letterSpacing: 0.5, lineHeight: 1.35, textAlign: 'center', wordBreak: 'keep-all', textShadow: '0 2px 10px rgba(0,0,0,.6)'}}>
				{cur.text}
			</div>
		</div>
	);
};

const AdBadge: React.FC = () => (
	<div style={{position: 'absolute', top: 40, right: 48, fontSize: 22, fontWeight: 400, color: C.sub, border: `2px solid ${C.sub}`, borderRadius: 8, padding: '2px 12px', opacity: 0.85, background: 'rgba(16,14,11,.6)'}}>
		광고
	</div>
);

export const ProductPromo: React.FC<ProductPromoProps> = (p) => {
	const frame = useCurrentFrame();
	const expected = expectedSalePrice(p.listPrice, p.discount);
	if (frame === 0 && expected !== p.salePrice) {
		console.warn(`salePrice ${p.salePrice} does not match listPrice ${p.listPrice} at ${p.discount}% (expected ${expected}). Showing props value.`);
	}
	const grain = grainDissolve({colors: ['#2A221B', '#6B5236', '#3E3550'], colorBack: C.bg, noise: 0.45});
	const grainTiming = linearTiming({durationInFrames: GRAIN});
	const fadeTiming = linearTiming({durationInFrames: FADE});
	const visuals = [
		<PriceVisual key="price" color={p.colors[0]} salePrice={p.salePrice} />,
		<ColorVisual key="color" colors={p.colors} />,
		<DurableVisual key="durable" color={p.colors[0]} />,
		<StorageVisual key="storage" color={p.colors[0]} />,
	];
	return (
		<>
			<AbsoluteFill style={{fontFamily, color: C.ink, backgroundColor: C.bg}}>
				<TransitionSeries>
					<TransitionSeries.Sequence durationInFrames={SCENES.title} name="① 타이틀 · Pack Up">
						<TitleScene {...p} />
					</TransitionSeries.Sequence>
					{p.points.map((pt, i) => (
						<React.Fragment key={i}>
							<TransitionSeries.Transition presentation={grain} timing={grainTiming} />
							<TransitionSeries.Sequence durationInFrames={SCENES.point} name={`포인트 ${i + 1}`}>
								<PointScene index={i} text={pt} visual={visuals[i]} />
							</TransitionSeries.Sequence>
						</React.Fragment>
					))}
					<TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />
					<TransitionSeries.Sequence durationInFrames={SCENES.detail} name="⑥ 디테일 · The Details">
						<DetailScene {...p} />
					</TransitionSeries.Sequence>
					<TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />
					<TransitionSeries.Sequence durationInFrames={SCENES.chart} name="⑥-2 판매량 차트">
						<ChartScene {...p} />
					</TransitionSeries.Sequence>
					<TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />
					<TransitionSeries.Sequence durationInFrames={SCENES.reviews} name="⑦ 리뷰 · GitHub Stars">
						<ReviewScene {...p} />
					</TransitionSeries.Sequence>
					<TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />
					<TransitionSeries.Sequence durationInFrames={SCENES.hype} name="⑦-2 Hype Reel · 릴스 홍보">
						<HypeReelScene {...p} />
					</TransitionSeries.Sequence>
					<TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />
					<TransitionSeries.Sequence durationInFrames={SCENES.discount} name="⑧ 할인">
						<DiscountScene {...p} />
					</TransitionSeries.Sequence>
					<TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />
					<TransitionSeries.Sequence durationInFrames={SCENES.follow} name="⑨ 공식 계정 · X Follow Card">
						<FollowScene {...p} />
					</TransitionSeries.Sequence>
					<TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />
					<TransitionSeries.Sequence durationInFrames={SCENES.cta} name="⑩ CTA">
						<CtaScene {...p} />
					</TransitionSeries.Sequence>
				</TransitionSeries>
				{p.narrationVolume > 0 ? <Audio name="내레이션" src={staticFile(p.narrationFile)} volume={p.narrationVolume} /> : null}
				<CinemaOverlay />
				{p.showCaptions ? <Subtitles captions={p.captions} /> : null}
				{p.showAdBadge ? <AdBadge /> : null}
			</AbsoluteFill>
			<CaptionedAudio durationInFrames={2700.06} />
		</>
	);
};

const CaptionedAudioInner = () => {
	return (
		<>
			<Audio2 src={staticFile('ProductPromo90-요약-녹음목소리.mp3')} />
			<BasicCaptions
				captions={[
					{
						text: '작은',
						startMs: 1100,
						endMs: 1580,
						timestampMs: 1340,
						confidence: null,
					},
					{
						text: ' 행복을',
						startMs: 1580,
						endMs: 1940,
						timestampMs: 1760,
						confidence: null,
					},
					{
						text: ' 담는',
						startMs: 1940,
						endMs: 2420,
						timestampMs: 2180,
						confidence: null,
					},
					{
						text: ' 가방,',
						startMs: 2420,
						endMs: 2920,
						timestampMs: 2670,
						confidence: null,
					},
					{
						text: ' 룬웨아',
						startMs: 3080,
						endMs: 3640,
						timestampMs: 3360,
						confidence: null,
					},
					{
						text: ' 데일리',
						startMs: 3640,
						endMs: 4300,
						timestampMs: 3970,
						confidence: null,
					},
					{
						text: ' 백',
						startMs: 4300,
						endMs: 7660,
						timestampMs: 5980,
						confidence: null,
					},
					{
						text: ' 저렴한',
						startMs: 8160,
						endMs: 8740,
						timestampMs: 8450,
						confidence: null,
					},
					{
						text: ' 가격에',
						startMs: 8740,
						endMs: 9420,
						timestampMs: 9080,
						confidence: null,
					},
					{
						text: ' 고르는',
						startMs: 9420,
						endMs: 9860,
						timestampMs: 9640,
						confidence: null,
					},
					{
						text: ' 재미가',
						startMs: 9860,
						endMs: 10260,
						timestampMs: 10060,
						confidence: null,
					},
					{
						text: ' 있는',
						startMs: 10260,
						endMs: 10580,
						timestampMs: 10420,
						confidence: null,
					},
					{
						text: ' 다양한',
						startMs: 10580,
						endMs: 11160,
						timestampMs: 10870,
						confidence: null,
					},
					{
						text: ' 컬러',
						startMs: 11160,
						endMs: 13080,
						timestampMs: 12120,
						confidence: null,
					},
					{
						text: ' 튼튼한',
						startMs: 20760,
						endMs: 21580,
						timestampMs: 21170,
						confidence: null,
					},
					{
						text: ' 내구성과',
						startMs: 21580,
						endMs: 22420,
						timestampMs: 22000,
						confidence: null,
					},
					{
						text: ' 넉넉한',
						startMs: 22420,
						endMs: 23080,
						timestampMs: 22750,
						confidence: null,
					},
					{
						text: ' 수납공간까지',
						startMs: 23080,
						endMs: 24160,
						timestampMs: 23620,
						confidence: null,
					},
					{
						text: ' 갖췄어요.',
						startMs: 24160,
						endMs: 25260,
						timestampMs: 24710,
						confidence: null,
					},
					{
						text: ' 장식부터',
						startMs: 33940,
						endMs: 34900,
						timestampMs: 34420,
						confidence: null,
					},
					{
						text: ' 바닥',
						startMs: 34900,
						endMs: 35240,
						timestampMs: 35070,
						confidence: null,
					},
					{
						text: ' 진까지',
						startMs: 35240,
						endMs: 36440,
						timestampMs: 35840,
						confidence: null,
					},
					{
						text: ' 디테일',
						startMs: 36440,
						endMs: 37000,
						timestampMs: 36720,
						confidence: null,
					},
					{
						text: ' 하나하나',
						startMs: 37000,
						endMs: 37660,
						timestampMs: 37330,
						confidence: null,
					},
					{
						text: ' 꼼꼼하게',
						startMs: 37660,
						endMs: 40080,
						timestampMs: 38870,
						confidence: null,
					},
					{
						text: ' 가장',
						startMs: 43020,
						endMs: 43340,
						timestampMs: 43180,
						confidence: null,
					},
					{
						text: ' 많이',
						startMs: 43340,
						endMs: 43580,
						timestampMs: 43460,
						confidence: null,
					},
					{
						text: ' 팔린',
						startMs: 43580,
						endMs: 43980,
						timestampMs: 43780,
						confidence: null,
					},
					{
						text: ' 가방',
						startMs: 43980,
						endMs: 44480,
						timestampMs: 44230,
						confidence: null,
					},
					{
						text: ' 데일리',
						startMs: 44480,
						endMs: 45160,
						timestampMs: 44820,
						confidence: null,
					},
					{
						text: ' 100',
						startMs: 45160,
						endMs: 47440,
						timestampMs: 46300,
						confidence: null,
					},
					{
						text: ' 구매',
						startMs: 52220,
						endMs: 52560,
						timestampMs: 52390,
						confidence: null,
					},
					{
						text: ' 후기',
						startMs: 52560,
						endMs: 53020,
						timestampMs: 52790,
						confidence: null,
					},
					{
						text: ' 평점은',
						startMs: 53020,
						endMs: 53700,
						timestampMs: 53360,
						confidence: null,
					},
					{
						text: ' 4',
						startMs: 53700,
						endMs: 53840,
						timestampMs: 53770,
						confidence: null,
					},
					{
						text: '.8점이에요',
						startMs: 53840,
						endMs: 56900,
						timestampMs: 55370,
						confidence: null,
					},
					{
						text: ' 릴스로도',
						startMs: 60640,
						endMs: 61360,
						timestampMs: 61000,
						confidence: null,
					},
					{
						text: ' 만나보세요',
						startMs: 61360,
						endMs: 63900,
						timestampMs: 62630,
						confidence: null,
					},
					{
						text: ' 30',
						startMs: 67380,
						endMs: 67940,
						timestampMs: 67660,
						confidence: null,
					},
					{
						text: '%',
						startMs: 67940,
						endMs: 67960,
						timestampMs: 67950,
						confidence: null,
					},
					{
						text: ' 할인',
						startMs: 68180,
						endMs: 69020,
						timestampMs: 68600,
						confidence: null,
					},
					{
						text: ' 23',
						startMs: 69020,
						endMs: 69260,
						timestampMs: 69140,
						confidence: null,
					},
					{
						text: ',000원',
						startMs: 69260,
						endMs: 69980,
						timestampMs: 69620,
						confidence: null,
					},
					{
						text: ' 지금',
						startMs: 67120,
						endMs: 67460,
						timestampMs: 67290,
						confidence: null,
					},
					{
						text: ' 30',
						startMs: 67460,
						endMs: 67920,
						timestampMs: 67690,
						confidence: null,
					},
					{
						text: '%',
						startMs: 67920,
						endMs: 67940,
						timestampMs: 67930,
						confidence: null,
					},
					{
						text: ' 할인',
						startMs: 68180,
						endMs: 68800,
						timestampMs: 68490,
						confidence: null,
					},
					{
						text: ' 2300원',
						startMs: 68800,
						endMs: 71980,
						timestampMs: 70390,
						confidence: null,
					},
					{
						text: ' 공식',
						startMs: 75140,
						endMs: 75500,
						timestampMs: 75320,
						confidence: null,
					},
					{
						text: ' 계정을',
						startMs: 75500,
						endMs: 76020,
						timestampMs: 75760,
						confidence: null,
					},
					{
						text: ' 팔로우하고',
						startMs: 76020,
						endMs: 77000,
						timestampMs: 76510,
						confidence: null,
					},
					{
						text: ' 새',
						startMs: 77000,
						endMs: 77240,
						timestampMs: 77120,
						confidence: null,
					},
					{
						text: ' 소식을',
						startMs: 77240,
						endMs: 77680,
						timestampMs: 77460,
						confidence: null,
					},
					{
						text: ' 받아',
						startMs: 77680,
						endMs: 78060,
						timestampMs: 77870,
						confidence: null,
					},
					{
						text: ' 보세요.',
						startMs: 78060,
						endMs: 78820,
						timestampMs: 78440,
						confidence: null,
					},
					{
						text: ' 룬에아',
						startMs: 81720,
						endMs: 82300,
						timestampMs: 82010,
						confidence: null,
					},
					{
						text: ' 데일리',
						startMs: 82300,
						endMs: 82840,
						timestampMs: 82570,
						confidence: null,
					},
					{
						text: ' 백',
						startMs: 82840,
						endMs: 83480,
						timestampMs: 83160,
						confidence: null,
					},
					{
						text: ' 지금',
						startMs: 83480,
						endMs: 83720,
						timestampMs: 83600,
						confidence: null,
					},
					{
						text: ' 주문하세요.',
						startMs: 83720,
						endMs: 84440,
						timestampMs: 84080,
						confidence: null,
					},
				]}
			/>
		</>
	);
};

export const CaptionedAudio = Interactive.create({
	Component: CaptionedAudioInner,
	layout: 'absolute-fill',
});
