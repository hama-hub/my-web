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

export const newsBriefSchema = z.object({
	kicker: z.string(),
	programLabel: z.string(),
	dateLabel: z.string(),
	title: z.string(),
	headline: z.string(),
	highlight: z.string(),
	subheadlines: z.array(z.string()).max(3),
	stats: z
		.array(
			z.object({
				prefix: z.string(),
				value: z.number(),
				unit: z.string(),
				label: z.string(),
			}),
		)
		.max(3),
	points: z.array(z.string()).max(3),
	sources: z.array(z.string()),
});

export type NewsBriefProps = z.infer<typeof newsBriefSchema>;

const C = {
	bg: '#0B1526',
	panel: '#12223A',
	bar: 'rgba(14, 27, 46, 0.94)',
	red: '#E0423A',
	text: '#FFFFFF',
	sub: '#B8C8E6',
	line: 'rgba(184, 200, 230, 0.14)',
};

const SAFE_X = 96;
const SAFE_Y = 54;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const useIn = (delay = 0, seconds = 0.8) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({
		frame: frame - delay,
		fps,
		config: {damping: 200},
		durationInFrames: Math.round(seconds * fps),
	});
};

// Every scene fades out over its last 10 frames so cuts stay clean.
const SceneFade: React.FC<{duration: number; children: React.ReactNode}> = ({
	duration,
	children,
}) => {
	const frame = useCurrentFrame();
	const opacity = interpolate(frame, [duration - 10, duration], [1, 0], clamp);
	return <AbsoluteFill style={{opacity}}>{children}</AbsoluteFill>;
};

const Highlighted: React.FC<{text: string; word: string}> = ({text, word}) => {
	const i = word ? text.indexOf(word) : -1;
	if (i < 0) return <>{text}</>;
	return (
		<>
			{text.slice(0, i)}
			<span style={{color: C.red}}>{word}</span>
			{text.slice(i + word.length)}
		</>
	);
};

const Background: React.FC = () => (
	<AbsoluteFill
		style={{
			backgroundColor: C.bg,
			backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px), radial-gradient(circle at 78% 20%, rgba(61,107,245,0.18), transparent 55%)`,
			backgroundSize: '96px 96px, 96px 96px, 100% 100%',
		}}
	/>
);

const Header: React.FC<{programLabel: string; dateLabel: string}> = ({
	programLabel,
	dateLabel,
}) => {
	const p = useIn(0, 0.6);
	return (
		<div
			style={{
				position: 'absolute',
				top: SAFE_Y,
				left: SAFE_X,
				right: SAFE_X,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				opacity: p,
				fontSize: 26,
				fontWeight: 700,
				color: C.sub,
				letterSpacing: 2,
			}}
		>
			<div style={{display: 'flex', alignItems: 'center', gap: 16}}>
				<div style={{width: 14, height: 14, borderRadius: 7, background: C.red}} />
				{programLabel}
			</div>
			<div>{dateLabel}</div>
		</div>
	);
};

// ① 0:00–0:02.5
const Opening: React.FC<NewsBriefProps> = ({kicker, programLabel, dateLabel, title}) => {
	const frame = useCurrentFrame();
	const {width} = useVideoConfig();
	const bar = interpolate(frame, [0, 22], [-width, 0], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const p1 = useIn(8);
	const p2 = useIn(16);
	return (
		<AbsoluteFill style={{justifyContent: 'center', paddingLeft: SAFE_X}}>
			<div
				style={{
					position: 'absolute',
					top: 430,
					left: 0,
					width,
					height: 10,
					background: C.red,
					translate: `${bar}px 0`,
				}}
			/>
			<div
				style={{
					display: 'flex',
					alignItems: 'center',
					gap: 24,
					marginTop: -120,
					opacity: p1,
					translate: `${interpolate(p1, [0, 1], [-80, 0])}px 0`,
				}}
			>
				<span
					style={{
						background: C.red,
						padding: '8px 22px',
						fontSize: 34,
						fontWeight: 900,
						letterSpacing: 4,
					}}
				>
					{kicker}
				</span>
				<span style={{fontSize: 34, fontWeight: 700, color: C.sub}}>
					{programLabel} · {dateLabel}
				</span>
			</div>
			<div
				style={{
					marginTop: 72,
					fontSize: 128,
					fontWeight: 900,
					lineHeight: 1.1,
					wordBreak: 'keep-all',
					opacity: p2,
					translate: `${interpolate(p2, [0, 1], [-120, 0])}px 0`,
				}}
			>
				{title}
			</div>
		</AbsoluteFill>
	);
};

// ② 0:02.5–0:08
const HeadlineStack: React.FC<NewsBriefProps> = ({headline, highlight, subheadlines}) => {
	const {fps} = useVideoConfig();
	const p = useIn(0);
	return (
		<AbsoluteFill style={{padding: `200px ${SAFE_X}px 0`}}>
			<div
				style={{
					fontSize: 108,
					fontWeight: 900,
					lineHeight: 1.12,
					wordBreak: 'keep-all',
					maxWidth: 1500,
					opacity: p,
					translate: `0 ${interpolate(p, [0, 1], [48, 0])}px`,
				}}
			>
				<Highlighted text={headline} word={highlight} />
			</div>
			<div style={{marginTop: 56, display: 'flex', flexDirection: 'column', gap: 26}}>
				{subheadlines.map((s, i) => (
					<Sequence
						key={i}
						from={Math.round((0.6 + i * 1.2) * fps)}
						layout="none"
					>
						<SubLine index={i} text={s} />
					</Sequence>
				))}
			</div>
		</AbsoluteFill>
	);
};

const SubLine: React.FC<{index: number; text: string}> = ({index, text}) => {
	const p = useIn(0, 0.6);
	return (
		<div
			style={{
				display: 'flex',
				alignItems: 'center',
				gap: 28,
				opacity: p,
				translate: `${interpolate(p, [0, 1], [-60, 0])}px 0`,
			}}
		>
			<span
				style={{
					minWidth: 72,
					textAlign: 'center',
					border: `3px solid ${C.red}`,
					color: C.red,
					fontSize: 30,
					fontWeight: 900,
					padding: '4px 0',
				}}
			>
				{String(index + 1).padStart(2, '0')}
			</span>
			<span style={{fontSize: 48, fontWeight: 700, color: C.sub, wordBreak: 'keep-all'}}>
				{text}
			</span>
		</div>
	);
};

// ③ 0:08–0:14
const StatCards: React.FC<{stats: NewsBriefProps['stats']}> = ({stats}) => (
	<AbsoluteFill
		style={{
			padding: `0 ${SAFE_X}px`,
			flexDirection: 'row',
			alignItems: 'center',
			gap: 48,
			marginTop: -40,
		}}
	>
		{stats.map((s, i) => (
			<StatCard key={i} stat={s} delay={i * 8} />
		))}
	</AbsoluteFill>
);

const StatCard: React.FC<{stat: NewsBriefProps['stats'][number]; delay: number}> = ({
	stat,
	delay,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = useIn(delay);
	const start = delay + 6;
	const n = interpolate(frame, [start, start + Math.round(0.9 * fps)], [0, stat.value], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const decimals = Number.isInteger(stat.value) ? 0 : 1;
	return (
		<div
			style={{
				flex: 1,
				height: 430,
				background: C.panel,
				borderTop: `8px solid ${C.red}`,
				padding: '48px 48px',
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'space-between',
				opacity: p,
				translate: `0 ${interpolate(p, [0, 1], [60, 0])}px`,
			}}
		>
			<div style={{fontSize: 34, fontWeight: 700, color: C.sub, wordBreak: 'keep-all'}}>
				{stat.label}
			</div>
			<div style={{display: 'flex', alignItems: 'baseline', gap: 12}}>
				<span style={{fontSize: 150, fontWeight: 900, lineHeight: 1}}>
					{stat.prefix}
					{n.toLocaleString('ko-KR', {
						minimumFractionDigits: decimals,
						maximumFractionDigits: decimals,
					})}
				</span>
				<span style={{fontSize: 52, fontWeight: 900, color: C.red}}>{stat.unit}</span>
			</div>
		</div>
	);
};

// ④ 0:14–0:20
const TalkingPoints: React.FC<{points: string[]}> = ({points}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const step = Math.round(1.6 * fps);
	const active = Math.min(points.length - 1, Math.floor(frame / step));
	return (
		<AbsoluteFill style={{padding: `220px ${SAFE_X}px 0`}}>
			<div style={{display: 'flex', flexDirection: 'column', gap: 44}}>
				{points.map((pt, i) => (
					<Sequence key={i} from={i * step} layout="none">
						<PointLine text={pt} dim={i < active} />
					</Sequence>
				))}
			</div>
			<div
				style={{
					position: 'absolute',
					left: SAFE_X,
					top: 760,
					display: 'flex',
					gap: 14,
				}}
			>
				{points.map((_, i) => (
					<div
						key={i}
						style={{
							width: i === active ? 44 : 14,
							height: 14,
							borderRadius: 7,
							background: i === active ? C.red : 'rgba(184,200,230,0.35)',
						}}
					/>
				))}
			</div>
		</AbsoluteFill>
	);
};

const PointLine: React.FC<{text: string; dim: boolean}> = ({text, dim}) => {
	const p = useIn(0, 0.7);
	return (
		<div
			style={{
				display: 'flex',
				alignItems: 'center',
				gap: 30,
				opacity: p * (dim ? 0.4 : 1),
				translate: `${interpolate(p, [0, 1], [80, 0])}px 0`,
			}}
		>
			<div style={{width: 10, height: 72, background: C.red}} />
			<div style={{fontSize: 64, fontWeight: 900, wordBreak: 'keep-all'}}>{text}</div>
		</div>
	);
};

// ⑤ 0:20–0:24
const SourceEnd: React.FC<NewsBriefProps> = ({sources, dateLabel, programLabel, headline}) => {
	const p1 = useIn(0);
	const p2 = useIn(10);
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
			<div
				style={{
					opacity: p1,
					scale: String(interpolate(p1, [0, 1], [0.92, 1])),
					border: `3px solid ${C.red}`,
					padding: '18px 40px',
					fontSize: 40,
					fontWeight: 900,
					letterSpacing: 6,
				}}
			>
				{programLabel}
			</div>
			<div
				style={{
					marginTop: 44,
					fontSize: 64,
					fontWeight: 900,
					wordBreak: 'keep-all',
					opacity: p1,
				}}
			>
				{headline}
			</div>
			<div
				style={{
					marginTop: 56,
					display: 'flex',
					gap: 20,
					opacity: p2,
					translate: `0 ${interpolate(p2, [0, 1], [24, 0])}px`,
				}}
			>
				<span style={{fontSize: 30, fontWeight: 700, color: C.sub}}>
					출처 · {sources.join(' · ')}
				</span>
			</div>
			<div style={{marginTop: 18, fontSize: 26, fontWeight: 700, color: C.sub, opacity: p2 * 0.8}}>
				{dateLabel}
			</div>
		</AbsoluteFill>
	);
};

// Lower third, scenes ②–④
const LowerThird: React.FC<{text: string}> = ({text}) => {
	const p = useIn(0, 0.6);
	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				bottom: SAFE_Y,
				height: 88,
				background: C.bar,
				display: 'flex',
				alignItems: 'center',
				translate: `0 ${interpolate(p, [0, 1], [140, 0])}px`,
			}}
		>
			<div style={{width: 8, alignSelf: 'stretch', background: C.red, marginLeft: SAFE_X}} />
			<span
				style={{
					background: C.red,
					fontSize: 26,
					fontWeight: 900,
					padding: '6px 16px',
					marginLeft: 24,
					letterSpacing: 2,
				}}
			>
				속보
			</span>
			<span style={{marginLeft: 24, fontSize: 36, fontWeight: 700}}>{text}</span>
		</div>
	);
};

export const NewsBrief: React.FC<NewsBriefProps> = (props) => {
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const at = (sec: number) => Math.round(sec * fps);
	const fade = interpolate(
		frame,
		[0, 8, durationInFrames - 12, durationInFrames - 1],
		[0, 1, 1, 0],
		clamp,
	);
	const lower = props.subheadlines.length > 0 ? props.subheadlines.join(' · ') : props.headline;

	return (
		<AbsoluteFill style={{color: C.text, fontFamily, opacity: fade}}>
			<Background />
			<Sequence from={at(2.5)} durationInFrames={at(17.5)} layout="none">
				<Header programLabel={props.programLabel} dateLabel={props.dateLabel} />
			</Sequence>
			<Sequence from={0} durationInFrames={at(2.5)} name="① 오프닝">
				<SceneFade duration={at(2.5)}>
					<Opening {...props} />
				</SceneFade>
			</Sequence>
			<Sequence from={at(2.5)} durationInFrames={at(5.5)} name="② 헤드라인">
				<SceneFade duration={at(5.5)}>
					<HeadlineStack {...props} />
				</SceneFade>
			</Sequence>
			<Sequence from={at(8)} durationInFrames={at(6)} name="③ 핵심 수치">
				<SceneFade duration={at(6)}>
					<StatCards stats={props.stats} />
				</SceneFade>
			</Sequence>
			<Sequence from={at(14)} durationInFrames={at(6)} name="④ 본문">
				<SceneFade duration={at(6)}>
					<TalkingPoints points={props.points} />
				</SceneFade>
			</Sequence>
			<Sequence from={at(2.5)} durationInFrames={at(17.5)} name="로어서드" layout="none">
				<LowerThird text={`${props.headline} — ${lower}`} />
			</Sequence>
			<Sequence from={at(20)} durationInFrames={at(4)} name="⑤ 출처">
				<SourceEnd {...props} />
			</Sequence>
		</AbsoluteFill>
	);
};
