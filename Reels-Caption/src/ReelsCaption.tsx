import React from 'react';
import {
	AbsoluteFill,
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

const wordSchema = z.object({
	text: z.string(),
	start: z.number(), // seconds, absolute video time
	end: z.number(),
});

export const reelsCaptionSchema = z.object({
	hookLines: z.array(z.string()).max(3),
	hookHighlight: z.string(),
	words: z.array(wordSchema),
	payoff: z.string(),
	payoffHighlight: z.string(),
	cta: z.string(),
	hookEnd: z.number(),
	payoffStart: z.number(),
	ctaStart: z.number(),
});

export type ReelsCaptionProps = z.infer<typeof reelsCaptionSchema>;

const C = {
	yellow: '#FFD43B',
	ink: '#0E1A2B',
	white: '#FFFFFF',
	shadow: '0 4px 16px rgba(0,0,0,.65)',
};

const W = 1080;
const H = 1920;
const SIDE = 72;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// Splits text around the highlight word and paints that part yellow.
const Highlighted: React.FC<{text: string; word: string}> = ({text, word}) => {
	const i = word ? text.indexOf(word) : -1;
	if (i < 0) return <>{text}</>;
	return (
		<>
			{text.slice(0, i)}
			<span style={{color: C.yellow}}>{word}</span>
			{text.slice(i + word.length)}
		</>
	);
};

const Background: React.FC = () => (
	<AbsoluteFill
		style={{
			background:
				'radial-gradient(circle at 20% 15%, rgba(124,77,255,.45), transparent 50%), radial-gradient(circle at 85% 80%, rgba(61,107,245,.35), transparent 55%), linear-gradient(180deg, #241a52 0%, #171436 55%, #0d0f26 100%)',
		}}
	/>
);

const GhostWord: React.FC<{text: string; opacity?: number}> = ({text, opacity = 0.07}) => (
	<div
		style={{
			position: 'absolute',
			top: 330,
			width: W,
			textAlign: 'center',
			fontSize: Math.min(360, Math.floor((W - SIDE * 2) / Math.max(1, text.length))),
			fontWeight: 900,
			lineHeight: 1,
			color: C.white,
			opacity,
			whiteSpace: 'nowrap',
			letterSpacing: -12,
		}}
	>
		{text}
	</div>
);

const ProgressBar: React.FC = () => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const w = interpolate(frame, [0, durationInFrames - 1], [0, W - SIDE * 2], clamp);
	return (
		<div
			style={{
				position: 'absolute',
				top: 236,
				left: SIDE,
				width: W - SIDE * 2,
				height: 8,
				borderRadius: 4,
				background: 'rgba(255,255,255,.18)',
			}}
		>
			<div style={{width: w, height: 8, borderRadius: 4, background: C.yellow}} />
		</div>
	);
};

// ① 0–3s: fully readable on frame 0, words pop from 0.85 → 1 with a tiny stagger.
const Hook: React.FC<{lines: string[]; highlight: string}> = ({lines, highlight}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return (
		<AbsoluteFill>
			<GhostWord text={highlight} opacity={0.1} />
			<div
				style={{
					position: 'absolute',
					top: H * 0.56 - 120,
					width: W,
					padding: `0 ${SIDE}px`,
					textAlign: 'center',
				}}
			>
				{lines.map((line, li) => (
					<div
						key={li}
						style={{
							display: 'flex',
							justifyContent: 'center',
							flexWrap: 'wrap',
							gap: '0 26px',
							fontSize: 116,
							fontWeight: 900,
							lineHeight: 1.22,
							color: C.white,
							textShadow: C.shadow,
							wordBreak: 'keep-all',
						}}
					>
						{line.split(' ').map((word, wi) => {
							const pop = spring({
								frame: frame - (li * 2 + wi) * 3,
								fps,
								config: {damping: 12},
							});
							return (
								<span
									key={wi}
									style={{
										display: 'inline-block',
										scale: String(interpolate(pop, [0, 1], [0.85, 1], clamp)),
									}}
								>
									<Highlighted text={word} word={highlight} />
								</span>
							);
						})}
					</div>
				))}
			</div>
		</AbsoluteFill>
	);
};

// ② Word-by-word captions: exactly one word is boxed at a time.
const CaptionLine: React.FC<{words: ReelsCaptionProps['words']; sceneStart: number}> = ({
	words,
	sceneStart,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = sceneStart + frame / fps;
	const activeIndex = words.findIndex((w) => t >= w.start && t < w.end);
	const enter = spring({frame, fps, config: {damping: 200}, durationInFrames: 12});
	return (
		<AbsoluteFill>
			{activeIndex >= 0 ? <GhostWord text={words[activeIndex].text} /> : null}
			<div
				style={{
					position: 'absolute',
					top: H * 0.6,
					width: W,
					padding: `0 ${SIDE}px`,
					display: 'flex',
					flexWrap: 'wrap',
					justifyContent: 'center',
					gap: '14px 18px',
					opacity: enter,
					translate: `0 ${interpolate(enter, [0, 1], [40, 0])}px`,
				}}
			>
				{words.map((w, i) => {
					const on = i === activeIndex;
					const pop = spring({
						frame: frame - Math.round((w.start - sceneStart) * fps),
						fps,
						config: {damping: 12},
					});
					return (
						<span
							key={i}
							style={{
								display: 'inline-block',
								fontSize: 76,
								fontWeight: 900,
								lineHeight: 1.2,
								borderRadius: 14,
								padding: '4px 16px',
								color: on ? C.ink : C.white,
								backgroundColor: on ? C.yellow : 'transparent',
								scale: on ? String(interpolate(pop, [0, 1], [0.9, 1.08], clamp)) : '1',
								textShadow: on ? 'none' : C.shadow,
								opacity: t < w.start ? 0.45 : 1,
								wordBreak: 'keep-all',
							}}
						>
							{w.text}
						</span>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

// ③ Payoff: dimmed background, the line rises in.
const Payoff: React.FC<{text: string; highlight: string}> = ({text, highlight}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame, fps, config: {damping: 200}, durationInFrames: 15});
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{background: 'rgba(0,0,0,.35)', opacity: p}} />
			<div
				style={{
					position: 'absolute',
					top: H * 0.56,
					width: W,
					padding: `0 ${SIDE}px`,
					textAlign: 'center',
					fontSize: 96,
					fontWeight: 900,
					lineHeight: 1.25,
					color: C.white,
					textShadow: C.shadow,
					wordBreak: 'keep-all',
					opacity: p,
					translate: `0 ${interpolate(p, [0, 1], [80, 0])}px`,
				}}
			>
				<Highlighted text={text} word={highlight} />
			</div>
		</AbsoluteFill>
	);
};

// ④ CTA: pill button whose pulse restarts every second (frame % 30, deterministic).
const CTA: React.FC<{text: string}> = ({text}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const enter = spring({frame, fps, config: {damping: 14}, durationInFrames: 18});
	const pulse = spring({frame: frame % fps, fps, config: {damping: 10}, durationInFrames: 20});
	const beat = frame >= fps * 0.6 ? interpolate(pulse, [0, 1], [1.06, 1]) : 1;
	const ring = interpolate(frame % fps, [0, fps], [1, 1.35], clamp);
	const ringOpacity = interpolate(frame % fps, [0, fps], [0.6, 0], clamp);
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{background: 'rgba(0,0,0,.35)'}} />
			<div
				style={{
					position: 'absolute',
					top: H * 0.62,
					width: W,
					display: 'flex',
					justifyContent: 'center',
				}}
			>
				<div style={{position: 'relative', scale: String(enter * beat)}}>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							borderRadius: 999,
							border: `6px solid ${C.yellow}`,
							scale: String(ring),
							opacity: ringOpacity,
						}}
					/>
					<div
						style={{
							background: C.yellow,
							color: C.ink,
							borderRadius: 999,
							padding: '36px 84px',
							fontSize: 72,
							fontWeight: 900,
							boxShadow: '0 18px 48px rgba(0,0,0,.45)',
							whiteSpace: 'nowrap',
						}}
					>
						{text}
					</div>
				</div>
			</div>
		</AbsoluteFill>
	);
};

export const ReelsCaption: React.FC<ReelsCaptionProps> = (props) => {
	const {fps, durationInFrames} = useVideoConfig();
	const at = (s: number) => Math.round(s * fps);
	const hookEnd = at(props.hookEnd);
	const payoffStart = at(props.payoffStart);
	const ctaStart = at(props.ctaStart);
	return (
		<AbsoluteFill style={{fontFamily}}>
			<Background />
			<Sequence from={0} durationInFrames={hookEnd} name="① 후킹">
				<Hook lines={props.hookLines} highlight={props.hookHighlight} />
			</Sequence>
			<Sequence from={hookEnd} durationInFrames={payoffStart - hookEnd} name="② 단어 강조 자막">
				<CaptionLine words={props.words} sceneStart={props.hookEnd} />
			</Sequence>
			<Sequence from={payoffStart} durationInFrames={ctaStart - payoffStart} name="③ 페이오프">
				<Payoff text={props.payoff} highlight={props.payoffHighlight} />
			</Sequence>
			<Sequence from={ctaStart} durationInFrames={durationInFrames - ctaStart} name="④ CTA">
				<CTA text={props.cta} />
			</Sequence>
			<ProgressBar />
		</AbsoluteFill>
	);
};
