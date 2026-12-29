import { duotone } from '@remotion/effects/duotone';
import React from 'react';
import {
	AbsoluteFill,
	Easing,
	Sequence,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
	CanvasImage,
	staticFile,
	Interactive,
	Solid,
} from 'remotion';
import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import {z} from 'zod';

const {fontFamily} = loadFont('normal', {
	weights: ['500', '700', '900'],
	subsets: ['korean', 'latin'],
	ignoreTooManyRequestsWarning: true,
});

export const dataChartSchema = z.object({
	title: z.string(),
	subtitle: z.string(),
	unit: z.string(),
	source: z.string(),
	bars: z.array(z.object({label: z.string(), value: z.number().min(0)})).min(2).max(7),
	highlightLabel: z.string(),
	callout: z.string(),
	takeaway: z.string(),
});

export type DataChartProps = z.infer<typeof dataChartSchema>;

const C = {
	bg: '#0E1B2E',
	panel: '#15263F',
	blue: '#3D6BF5',
	yellow: '#FFD43B',
	text: '#FFFFFF',
	sub: '#B8C8E6',
	grid: 'rgba(184,200,230,.16)',
	ink: '#0E1A2B',
};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const fmt = (n: number) => Math.round(n).toLocaleString('ko-KR');
const num: React.CSSProperties = {fontVariantNumeric: 'tabular-nums'};

// Plot box shared by bar and line scenes (px in the 1920×1080 frame).
const PLOT = {left: 220, right: 1700, top: 250, bottom: 850};
const PLOT_W = PLOT.right - PLOT.left;
const PLOT_H = PLOT.bottom - PLOT.top;

// Axis max = 4 × a "nice" tick step (1, 2, 2.5, 5 × 10^k), so ticks are round numbers.
const niceMax = (max: number) => {
	const raw = max / 4;
	const mag = Math.pow(10, Math.floor(Math.log10(raw)));
	const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
	return step * 4;
};

const useIn = (delay = 0, seconds = 0.7) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: Math.round(seconds * fps)});
};

const SceneFade: React.FC<{duration: number; children: React.ReactNode}> = ({duration, children}) => {
	const frame = useCurrentFrame();
	return <AbsoluteFill style={{opacity: interpolate(frame, [duration - 8, duration], [1, 0], clamp)}}>{children}</AbsoluteFill>;
};

// ① 0–2s
const Title: React.FC<DataChartProps> = ({title, subtitle, source}) => {
	const frame = useCurrentFrame();
	const p = useIn(0, 0.6);
	const line = interpolate(frame, [10, 40], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<AbsoluteFill style={{justifyContent: 'center', paddingLeft: 160}}>
			<div style={{opacity: p, translate: `0 ${interpolate(p, [0, 1], [-40, 0])}px`}}>
				<div style={{fontSize: 120, fontWeight: 900, lineHeight: 1.1}}>{title}</div>
				<div style={{marginTop: 18, height: 12, width: 760 * line, background: C.yellow, borderRadius: 6}} />
				<div style={{marginTop: 34, fontSize: 44, fontWeight: 700, color: C.sub}}>{subtitle}</div>
				<div style={{marginTop: 14, fontSize: 28, fontWeight: 500, color: C.sub}}>출처 · {source}</div>
			</div>
		</AbsoluteFill>
	);
};

const Header: React.FC<{title: string; subtitle: string}> = ({title, subtitle}) => (
	<div style={{position: 'absolute', top: 70, left: PLOT.left - 60, display: 'flex', alignItems: 'baseline', gap: 24}}>
		<span style={{fontSize: 52, fontWeight: 900}}>{title}</span>
		<span style={{fontSize: 28, fontWeight: 700, color: C.sub}}>{subtitle}</span>
	</div>
);

const Grid: React.FC<{max: number; unit: string}> = ({max, unit}) => {
	const ticks = [0, 0.25, 0.5, 0.75, 1];
	return (
		<>
			{ticks.map((t) => {
				const y = PLOT.bottom - t * PLOT_H;
				return (
					<React.Fragment key={t}>
						<div style={{position: 'absolute', left: PLOT.left, width: PLOT_W, top: y, height: t === 0 ? 3 : 1, background: t === 0 ? C.sub : C.grid}} />
						<div style={{position: 'absolute', left: PLOT.left - 120, width: 100, top: y - 18, textAlign: 'right', fontSize: 26, fontWeight: 500, color: C.sub, ...num}}>
							{fmt(max * t)}
						</div>
					</React.Fragment>
				);
			})}
			<div style={{position: 'absolute', left: PLOT.left - 120, width: 100, top: PLOT.top - 60, textAlign: 'right', fontSize: 24, fontWeight: 700, color: C.sub}}>
				({unit})
			</div>
		</>
	);
};

const slot = (i: number, n: number) => {
	const w = PLOT_W / n;
	return {cx: PLOT.left + w * (i + 0.5), barW: Math.min(180, w / 1.6)};
};

// ② 2–6s
const Bars: React.FC<DataChartProps & {max: number}> = ({bars, highlightLabel, max, unit}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return (
		<AbsoluteFill>
			<Grid max={max} unit={unit} />
			{bars.map((b, i) => {
				const p = spring({frame: frame - 8 - i * 5, fps, config: {damping: 200}, durationInFrames: Math.round(0.8 * fps)});
				const g = Math.min(1, Math.max(0, p));
				const h = (b.value / max) * PLOT_H * g;
				const {cx, barW} = slot(i, bars.length);
				const hi = b.label === highlightLabel;
				return (
					<React.Fragment key={b.label}>
						<div style={{position: 'absolute', left: cx - barW / 2, width: barW, top: PLOT.bottom - h, height: h, background: hi ? C.yellow : C.blue, borderRadius: '12px 12px 0 0'}} />
						<div style={{position: 'absolute', left: cx - 100, width: 200, top: PLOT.bottom - h - 62, textAlign: 'center', fontSize: 44, fontWeight: 900, color: hi ? C.yellow : C.text, opacity: g > 0.02 ? 1 : 0, ...num}}>
							{fmt(b.value * g)}
						</div>
						<div style={{position: 'absolute', left: cx - 100, width: 200, top: PLOT.bottom + 20, textAlign: 'center', fontSize: 34, fontWeight: 700, color: hi ? C.yellow : C.sub}}>
							{b.label}
						</div>
					</React.Fragment>
				);
			})}
		</AbsoluteFill>
	);
};

// ③ 6–10s: bars stay faint, the trend line draws over their tops.
const Line: React.FC<DataChartProps & {max: number}> = ({bars, highlightLabel, max, unit}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const progress = interpolate(frame, [10, 10 + Math.round(1.8 * fps)], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const pts = bars.map((b, i) => ({x: slot(i, bars.length).cx, y: PLOT.bottom - (b.value / max) * PLOT_H}));
	const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
	const n = bars.length - 1;
	return (
		<AbsoluteFill>
			<Grid max={max} unit={unit} />
			{bars.map((b, i) => {
				const {cx, barW} = slot(i, bars.length);
				const h = (b.value / max) * PLOT_H;
				const hi = b.label === highlightLabel;
				return (
					<React.Fragment key={b.label}>
						<div style={{position: 'absolute', left: cx - barW / 2, width: barW, top: PLOT.bottom - h, height: h, background: hi ? C.yellow : C.blue, opacity: 0.2, borderRadius: '12px 12px 0 0'}} />
						<div style={{position: 'absolute', left: cx - 100, width: 200, top: PLOT.bottom + 20, textAlign: 'center', fontSize: 34, fontWeight: 700, color: hi ? C.yellow : C.sub}}>
							{b.label}
						</div>
					</React.Fragment>
				);
			})}
			<svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
				<path d={d} pathLength={1} fill="none" stroke={C.text} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={1} strokeDashoffset={1 - progress} />
				{pts.map((p, i) => {
					const show = progress >= i / n - 0.001;
					const hi = bars[i].label === highlightLabel;
					return show ? <circle key={i} cx={p.x} cy={p.y} r={hi ? 18 : 13} fill={hi ? C.yellow : C.blue} stroke={C.text} strokeWidth={5} /> : null;
				})}
			</svg>
			{pts.map((p, i) => {
				const local = spring({frame: frame - 10 - Math.round((i / n) * 1.8 * fps), fps, config: {damping: 14}, durationInFrames: 14});
				const hi = bars[i].label === highlightLabel;
				return (
					<div key={i} style={{position: 'absolute', left: p.x - 100, width: 200, top: p.y - 78, textAlign: 'center', fontSize: 40, fontWeight: 900, color: hi ? C.yellow : C.text, opacity: local, scale: String(interpolate(local, [0, 1], [0.7, 1])), ...num}}>
						{fmt(bars[i].value)}
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

// ④ 10–14s: horizontal bars slide from month order into rank order.
const RankShift: React.FC<DataChartProps & {max: number}> = ({bars, highlightLabel, max}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const order = bars
		.map((b, i) => ({...b, i}))
		.sort((a, b) => b.value - a.value || a.i - b.i)
		.map((b) => b.i);
	const rankOf = (i: number) => order.indexOf(i);
	const move = interpolate(frame, [Math.round(0.9 * fps), Math.round(2.2 * fps)], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const enter = useIn(0, 0.6);
	const rowH = 112;
	const top = 250;
	const labelW = 150;
	const trackW = 1180;
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', top: 175, left: 160, fontSize: 30, fontWeight: 700, color: C.sub, opacity: enter}}>
				{move < 0.5 ? '월 순서' : '많은 순서'}
			</div>
			{bars.map((b, i) => {
				const y = top + interpolate(move, [0, 1], [i, rankOf(i)]) * rowH;
				const hi = b.label === highlightLabel;
				const w = (b.value / max) * trackW * enter;
				const badge = spring({frame: frame - Math.round(2.2 * fps), fps, config: {damping: 12}, durationInFrames: 16});
				return (
					<div key={b.label} style={{position: 'absolute', left: 160, top: y, height: rowH - 24, display: 'flex', alignItems: 'center', gap: 24}}>
						<div style={{width: 72, height: 72, borderRadius: 36, background: hi ? C.yellow : C.panel, color: hi ? C.ink : C.text, border: `3px solid ${hi ? C.yellow : C.sub}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 900, opacity: badge, scale: String(interpolate(badge, [0, 1], [0.5, 1]))}}>
							{rankOf(i) + 1}
						</div>
						<div style={{width: labelW, fontSize: 38, fontWeight: 700, color: hi ? C.yellow : C.text}}>{b.label}</div>
						<div style={{width: w, height: 64, borderRadius: '0 12px 12px 0', background: hi ? C.yellow : C.blue}} />
						<div style={{fontSize: 40, fontWeight: 900, color: hi ? C.yellow : C.text, opacity: enter, ...num}}>{fmt(b.value)}</div>
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

// ⑤ 14–16s
const Callout: React.FC<DataChartProps> = ({callout, takeaway}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame, fps, config: {damping: 12}});
	const t = useIn(10, 0.6);
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
			<div style={{fontSize: 240, fontWeight: 900, color: C.yellow, lineHeight: 1, scale: String(interpolate(p, [0, 1], [0.8, 1])), opacity: interpolate(p, [0, 0.3], [0, 1], clamp), ...num}}>
				{callout}
			</div>
			<div style={{marginTop: 40, fontSize: 52, fontWeight: 700, opacity: t, translate: `0 ${interpolate(t, [0, 1], [24, 0])}px`}}>{takeaway}</div>
		</AbsoluteFill>
	);
};

export const DataChart: React.FC<DataChartProps> = (props) => {
	const {fps} = useVideoConfig();
	const at = (s: number) => Math.round(s * fps);
	const max = niceMax(Math.max(...props.bars.map((b) => b.value)));
	return (
		<>
			<AbsoluteFill style={{backgroundColor: C.bg, color: C.text, fontFamily}}>
				<Sequence from={0} durationInFrames={at(2)} name="① 타이틀">
					<SceneFade duration={at(2)}>
						<Title {...props} />
					</SceneFade>
				</Sequence>
				<Sequence from={at(2)} durationInFrames={at(12)} name="헤더" layout="none">
					<Header title={props.title} subtitle={props.subtitle} />
				</Sequence>
				<Sequence from={at(2)} durationInFrames={at(4)} name="② 막대">
					<SceneFade duration={at(4)}>
						<Bars {...props} max={max} />
					</SceneFade>
				</Sequence>
				<Sequence from={at(6)} durationInFrames={at(4)} name="③ 선">
					<SceneFade duration={at(4)}>
						<Line {...props} max={max} />
					</SceneFade>
				</Sequence>
				<Sequence from={at(10)} durationInFrames={at(4)} name="④ 순위">
					<SceneFade duration={at(4)}>
						<RankShift {...props} max={max} />
					</SceneFade>
				</Sequence>
				<Sequence from={at(14)} durationInFrames={at(2)} name="⑤ 핵심 수치">
					<Callout {...props} />
				</Sequence>
				<Sequence from={at(2)} name="출처" layout="none">
					<div style={{position: 'absolute', right: 96, bottom: 54, fontSize: 26, fontWeight: 500, color: C.sub}}>출처 · {props.source}</div>
				</Sequence>
			</AbsoluteFill>
			<CanvasImage
				src={staticFile('images.jpg')}
				from={0}
				style={{
					position: 'absolute',
					translate: '809px 209px',
					scale: 6.422
				}}
				durationInFrames={14}
				effects={[duotone({
					darkColor: '#4e2fd6'
				})]}
				hidden
			/>
			<Interactive.Div
				name="Text"
				style={{
					position: 'absolute',
					translate: '882.6px 481.5px',
					fontFamily: 'sans-serif',
					fontSize: 81,
					color: 'white'
				}}
				from={452}
				durationInFrames={38}
				trimBefore={442}
			>Text</Interactive.Div>
			<CanvasImage
				src={staticFile('images.jpg')}
				style={{
					position: 'absolute',
					width: 302,
					height: 662,
					translate: '1693px -164.5px',
					scale: 0.503
				}}
			/>
		</>
	);
};
