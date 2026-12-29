import React from 'react';
import {
	AbsoluteFill,
	Easing,
	Sequence,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import {z} from 'zod';

const {fontFamily} = loadFont('normal', {
	weights: ['700', '900'],
	subsets: ['korean', 'latin'],
	ignoreTooManyRequestsWarning: true,
});

export const productPromoSchema = z.object({
	productName: z.string(),
	points: z.array(z.string()).max(4),
	colors: z.array(z.string()).min(1),
	listPrice: z.number().int().positive(),
	discount: z.number().min(0).max(100),
	salePrice: z.number().int().positive(),
	cta: z.string(),
	showAdBadge: z.boolean(),
});

export type ProductPromoProps = z.infer<typeof productPromoSchema>;

const C = {
	bg: '#0E1A2B',
	panel: '#16263D',
	yellow: '#FFD43B',
	sub: '#B8C8E6',
	ink: '#0E1A2B',
};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

export const expectedSalePrice = (listPrice: number, discount: number) =>
	Math.round((listPrice * (1 - discount / 100)) / 10) * 10;

// Illustrated tote bag (no product photo was supplied).
const Bag: React.FC<{color: string; size: number}> = ({color, size}) => (
	<svg width={size} height={size} viewBox="0 0 400 400">
		<ellipse cx="200" cy="372" rx="140" ry="14" fill="rgba(0,0,0,.35)" />
		<path d="M128 150 C128 60 272 60 272 150" fill="none" stroke="#2A2A2A" strokeWidth="20" strokeLinecap="round" />
		<path d="M128 150 C128 60 272 60 272 150" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="6" strokeLinecap="round" />
		<path d="M72 140 H328 L350 350 Q352 362 340 362 H60 Q48 362 50 350 Z" fill={color} />
		<path d="M72 140 H328 L333 186 H67 Z" fill="rgba(0,0,0,.14)" />
		<rect x="128" y="226" width="144" height="92" rx="14" fill="rgba(0,0,0,.12)" />
		<path d="M140 238 H260" stroke="rgba(255,255,255,.45)" strokeWidth="3" strokeDasharray="8 7" />
		<path d="M80 152 H320 M64 346 H336" stroke="rgba(255,255,255,.4)" strokeWidth="3" strokeDasharray="8 7" />
		<rect x="114" y="132" width="26" height="40" rx="6" fill="#C9A56A" />
		<rect x="260" y="132" width="26" height="40" rx="6" fill="#C9A56A" />
		<rect x="184" y="198" width="32" height="22" rx="6" fill="#C9A56A" />
	</svg>
);

const Glow: React.FC<{size: number; opacity?: number}> = ({size, opacity = 1}) => (
	<div
		style={{
			position: 'absolute',
			width: size,
			height: size,
			borderRadius: '50%',
			background: 'radial-gradient(circle, rgba(255,212,59,.28) 0%, rgba(255,212,59,.08) 45%, transparent 70%)',
			opacity,
		}}
	/>
);

const AdBadge: React.FC = () => (
	<div
		style={{
			position: 'absolute',
			top: 40,
			right: 48,
			fontSize: 22,
			fontWeight: 700,
			color: C.sub,
			border: `2px solid ${C.sub}`,
			borderRadius: 8,
			padding: '2px 12px',
			opacity: 0.8,
		}}
	>
		광고
	</div>
);

// ① 0–3s
const Hero: React.FC<ProductPromoProps> = ({productName, colors}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const card = spring({frame, fps, config: {damping: 14}});
	const title = spring({frame: frame - 4, fps, config: {damping: 200}, durationInFrames: 20});
	const ring = interpolate(frame, [0, 40], [0.5, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<AbsoluteFill style={{flexDirection: 'row', alignItems: 'center', padding: '0 160px', gap: 90}}>
			<div style={{position: 'relative', width: 620, height: 620, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', scale: String(ring)}}>
					<Glow size={900} />
				</div>
				<div
					style={{
						width: 560,
						height: 560,
						borderRadius: 48,
						background: C.panel,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						boxShadow: '0 30px 80px rgba(0,0,0,.45)',
						scale: String(interpolate(card, [0, 1], [0.9, 1])),
						opacity: interpolate(card, [0, 0.4], [0.55, 1], clamp),
					}}
				>
					<Bag color={colors[0]} size={460} />
				</div>
			</div>
			<div style={{opacity: title, translate: `${interpolate(title, [0, 1], [60, 0])}px 0`}}>
				<div style={{fontSize: 40, fontWeight: 700, color: C.yellow, letterSpacing: 6}}>DAILY BAG</div>
				<div style={{fontSize: 128, fontWeight: 900, lineHeight: 1.1, marginTop: 12, wordBreak: 'keep-all'}}>{productName}</div>
			</div>
		</AbsoluteFill>
	);
};

// ② 3–8s: points one by one; the bag swaps colours while the colour point is active.
const Points: React.FC<ProductPromoProps> = ({points, colors}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const step = Math.round(1.1 * fps);
	const offset = Math.round(0.2 * fps);
	const active = Math.max(0, Math.min(points.length - 1, Math.floor((frame - offset) / step)));
	const colorIdx = points.findIndex((p) => p.includes('컬러'));
	const colorPhase = colorIdx >= 0 && frame >= offset + colorIdx * step ? frame - (offset + colorIdx * step) : -1;
	const color = colorPhase >= 0 ? colors[Math.floor(colorPhase / 10) % colors.length] : colors[0];
	const bagIn = spring({frame, fps, config: {damping: 200}, durationInFrames: 18});
	return (
		<AbsoluteFill style={{flexDirection: 'row', alignItems: 'center', padding: '0 160px', justifyContent: 'space-between'}}>
			<div style={{display: 'flex', flexDirection: 'column', gap: 34}}>
				{points.map((pt, i) => (
					<Sequence key={i} from={offset + i * step} layout="none">
						<PointRow text={pt} dim={i < active} />
					</Sequence>
				))}
			</div>
			<div style={{position: 'relative', width: 560, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: bagIn}}>
				<div style={{position: 'absolute', top: -120, display: 'flex', justifyContent: 'center'}}>
					<Glow size={800} opacity={0.8} />
				</div>
				<Bag color={color} size={500} />
				<div style={{display: 'flex', gap: 18, marginTop: 10, opacity: colorPhase >= 0 ? 1 : 0}}>
					{colors.map((c, i) => (
						<div
							key={i}
							style={{
								width: 44,
								height: 44,
								borderRadius: 22,
								background: c,
								border: c === color ? `5px solid ${C.yellow}` : '5px solid rgba(255,255,255,.25)',
							}}
						/>
					))}
				</div>
			</div>
		</AbsoluteFill>
	);
};

const PointRow: React.FC<{text: string; dim: boolean}> = ({text, dim}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame, fps, config: {damping: 200}, durationInFrames: 16});
	return (
		<div
			style={{
				display: 'flex',
				alignItems: 'center',
				gap: 30,
				opacity: p * (dim ? 0.55 : 1),
				translate: `${interpolate(p, [0, 1], [-40, 0])}px 0`,
			}}
		>
			<div
				style={{
					width: 72,
					height: 72,
					borderRadius: 36,
					background: C.yellow,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				<svg width="40" height="40" viewBox="0 0 24 24">
					<path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke={C.ink} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
				</svg>
			</div>
			<div style={{fontSize: 72, fontWeight: 900, wordBreak: 'keep-all'}}>{text}</div>
		</div>
	);
};

// ③ 8–12s
const Discount: React.FC<{discount: number; listPrice: number; salePrice: number}> = ({discount, listPrice, salePrice}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const d = Math.round(
		interpolate(frame, [0, Math.round(0.9 * fps)], [0, discount], {...clamp, easing: Easing.out(Easing.cubic)}),
	);
	const pop = spring({frame, fps, config: {damping: 10}});
	const sale = spring({frame: frame - Math.round(0.5 * fps), fps, config: {damping: 12}});
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
			<Glow size={1300} />
			<div
				style={{
					fontSize: 260,
					fontWeight: 900,
					color: C.yellow,
					lineHeight: 1,
					scale: String(interpolate(pop, [0, 1], [0.7, 1], clamp)),
				}}
			>
				{d}
				<span style={{fontSize: 130}}>%</span>
				<span style={{fontSize: 130, marginLeft: 30}}>OFF</span>
			</div>
			<div style={{marginTop: 40, display: 'flex', alignItems: 'baseline', gap: 44}}>
				<span style={{fontSize: 64, fontWeight: 700, color: C.sub, textDecoration: 'line-through', textDecorationThickness: 5}}>
					{won(listPrice)}
				</span>
				<span
					style={{
						fontSize: 170,
						fontWeight: 900,
						color: '#FFFFFF',
						lineHeight: 1,
						display: 'inline-block',
						opacity: interpolate(sale, [0, 0.3], [0, 1], clamp),
						scale: String(interpolate(sale, [0, 1], [0.6, 1])),
					}}
				>
					{won(salePrice)}
				</span>
			</div>
		</AbsoluteFill>
	);
};

// ④ 12–15s
const CTA: React.FC<{label: string; productName: string; salePrice: number; color: string}> = ({label, productName, salePrice, color}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const enter = spring({frame, fps, config: {damping: 14}, durationInFrames: 18});
	const pulse = frame > 18 ? 1 + 0.04 * Math.sin(((frame % 24) / 24) * Math.PI * 2) : 1;
	const arrow = 8 * Math.sin(((frame % 24) / 24) * Math.PI * 2);
	return (
		<AbsoluteFill style={{alignItems: 'center'}}>
			<div style={{position: 'absolute', top: 90, display: 'flex', alignItems: 'center', gap: 50, opacity: enter}}>
				<Bag color={color} size={330} />
				<div>
					<div style={{fontSize: 96, fontWeight: 900}}>{productName}</div>
					<div style={{fontSize: 72, fontWeight: 900, color: C.yellow, marginTop: 6}}>{won(salePrice)}</div>
				</div>
			</div>
			<div
				style={{
					position: 'absolute',
					top: 760,
					minHeight: 112,
					display: 'flex',
					alignItems: 'center',
					gap: 22,
					background: C.yellow,
					color: C.ink,
					fontSize: 60,
					fontWeight: 900,
					padding: '0 76px',
					borderRadius: 999,
					boxShadow: '0 20px 50px rgba(255,212,59,.3)',
					scale: String(interpolate(enter, [0, 1], [0.8, 1]) * pulse),
					opacity: enter,
				}}
			>
				{label}
				<span style={{display: 'inline-block', translate: `${arrow}px 0`}}>→</span>
			</div>
		</AbsoluteFill>
	);
};

export const ProductPromo: React.FC<ProductPromoProps> = (p) => {
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const at = (s: number) => Math.round(s * fps);
	const expected = expectedSalePrice(p.listPrice, p.discount);
	if (frame === 0 && expected !== p.salePrice) {
		console.warn(
			`salePrice ${p.salePrice} does not match listPrice ${p.listPrice} at ${p.discount}% (expected ${expected}). Showing props value.`,
		);
	}
	const fadeOut = interpolate(frame, [durationInFrames - 8, durationInFrames - 1], [1, 0.85], clamp);
	return (
		<AbsoluteFill
			style={{
				fontFamily,
				color: '#FFFFFF',
				background: 'radial-gradient(circle at 50% 40%, #1B2E4B 0%, #0E1A2B 65%)',
				opacity: fadeOut,
			}}
		>
			<Sequence from={0} durationInFrames={at(3)} name="① 후킹">
				<Hero {...p} />
			</Sequence>
			<Sequence from={at(3)} durationInFrames={at(5)} name="② 핵심 포인트">
				<Points {...p} />
			</Sequence>
			<Sequence from={at(8)} durationInFrames={at(4)} name="③ 할인">
				<Discount discount={p.discount} listPrice={p.listPrice} salePrice={p.salePrice} />
			</Sequence>
			<Sequence from={at(12)} durationInFrames={at(3)} name="④ CTA">
				<CTA label={p.cta} productName={p.productName} salePrice={p.salePrice} color={p.colors[0]} />
			</Sequence>
			{p.showAdBadge ? <AdBadge /> : null}
		</AbsoluteFill>
	);
};
