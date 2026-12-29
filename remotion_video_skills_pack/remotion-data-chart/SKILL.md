---
name: remotion-data-chart
description: Remotion(React)으로 데이터·통계 차트 영상(16:9, 1920×1080, 30fps, 12~20초)을 만드는 스킬. 막대 차트가 0에서 자라나는 애니메이션, 선 차트 그리기, 순위 변동(막대 재배치), 핵심 수치 콜아웃을 구성하고 Composition ID DataChart로 렌더한다. "막대 차트 영상", "통계 애니메이션", "순위 변동 그래프", "숫자로 보는 영상" 요청이 나오면 사용한다.
---

# remotion-data-chart — 데이터 · 통계 차트 영상

숫자 목록을 받아 **타이틀 → 막대 → 선 → 순위 변동 → 핵심 수치** 순서로 숫자가 움직이는 통계 영상을 만든다.

## 언제 쓰나
- "월별 매출 막대 차트 영상으로", "구독자 수 추이 그래프", "순위가 바뀌는 차트"
- 기사·보고서·발표 자료의 숫자를 12~20초 영상으로 보여 줄 때

## 출력 규격

| 항목 | 기본값 | 비고 |
|---|---|---|
| 해상도 · 화면비 | **1920×1080 · 16:9** | 세로 차트가 필요하면 `1080×1920` |
| fps | **30fps** | |
| 길이 | **16초 = 480프레임** | 장면 구성: 2 + 4 + 4 + 4 + 2초 |
| 컴포지션 ID | **`DataChart`** | `src/Root.tsx`에 등록 |
| 파일 | `src/DataChart.tsx` | 컴포넌트 `DataChart`, props 타입 `DataChartProps` |
| 출력 | `out\chart.mp4` (H.264) | `npx remotion render DataChart out\chart.mp4` |
| 폰트 | Noto Sans KR 500·700·900 | 숫자는 `fontVariantNumeric: 'tabular-nums'` 권장 |

## 구성 씬 (16초 기준 · 30fps)

| 시간 | 프레임 | 씬 | 화면에 나오는 것 | 구현 포인트 |
|---|---|---|---|---|
| 0:00–0:02 | 0–60 | ① 타이틀 | 제목 + 부제(단위·기간) + 출처 | 위에서 페이드 인, 아래 강조 밑줄이 왼쪽→오른쪽 |
| 0:02–0:06 | 60–180 | ② 막대 차트 | 막대 5~7개가 0에서 자라고 값이 카운트업 | 막대마다 4~6프레임씩 `spring` 지연, 마지막 막대 강조색 |
| 0:06–0:10 | 180–300 | ③ 선 차트 | 꺾은선이 왼쪽에서 오른쪽으로 그려지고 점이 찍힘 | SVG `<path>` + `strokeDashoffset`(또는 `@remotion/paths`의 `evolvePath`) |
| 0:10–0:14 | 300–420 | ④ 순위 변동 | 막대가 새 순위 자리로 미끄러지고 순위 배지 교체 | 이전 순위 y → 새 순위 y를 `interpolate` + `Easing.inOut(Easing.cubic)` |
| 0:14–0:16 | 420–480 | ⑤ 핵심 수치 | 가장 큰 숫자 1개 + 한 줄 해석 + 출처 | 큰 숫자는 `spring`로 0.8→1 스케일, 화면 아래 출처 고정 |

## Remotion 구현 원칙

1. **모든 값은 프레임에서 계산한다.** `useCurrentFrame()` + `interpolate()`(+ `extrapolateRight: 'clamp'`), 등장 탄성은 `spring()`.
2. **막대 높이 = `값 / 최대값 × 플롯높이`.** 세로 축은 반드시 0에서 시작하고, 플롯 안에 값 라벨을 둔다.
3. **`Sequence`로 씬을 나누고** 씬 안에서 로컬 프레임을 쓴다. `AbsoluteFill`이 배경, 그 안에 SVG·라벨 레이어.
4. **SVG 선 그리기**: `pathLength={1}` + `strokeDasharray={1}` + `strokeDashoffset={1 - progress}` 가 가장 단순하고 안정적이다. 곡선 경로는 `@remotion/paths`의 `evolvePath(d, progress)` 사용.
5. **숫자 카운트업**: `Math.round(interpolate(frame, [0, 24], [0, value], {extrapolateRight: 'clamp'}))` → `toLocaleString('ko-KR')`.
6. **겹침 방지**: 막대 간격은 플롯 너비 ÷ (개수 × 1.6), 라벨은 10자 이내·필요하면 줄임. 값 라벨이 막대보다 길면 막대 위 16px에 배치.
7. **색**: 기본 막대 `#3D6BF5`, 강조 1개 `#FFD43B`(또는 `#F26B3A`), 배경 `#F6F1E7`(밝은) 또는 `#0E1B2E`(어두운) — 한 영상에 한 톤만.
8. **데이터 정직성**: props에 없는 수치·비교를 지어내지 않는다. 출처가 있으면 하단에 22px 이상으로 표기한다.

```tsx
// src/DataChart.tsx — 핵심 패턴
import React from 'react';
import {
  AbsoluteFill, Sequence, Easing,
  interpolate, spring, useCurrentFrame, useVideoConfig,
} from 'remotion';

const Bar: React.FC<{label: string; value: number; max: number; delay: number; highlight?: boolean}> =
({label, value, max, delay, highlight}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: Math.round(0.8 * fps)});
  const h = (value / max) * 100 * Math.min(1, p);
  return (
    <div style={{flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end'}}>
      <div style={{fontSize: 30, fontWeight: 800, marginBottom: 10}}>
        {Math.round(value * Math.min(1, p)).toLocaleString('ko-KR')}
      </div>
      <div style={{width: '100%', height: `${h}%`, borderRadius: '12px 12px 0 0',
        background: highlight ? '#FFD43B' : '#3D6BF5'}} />
      <div style={{fontSize: 28, marginTop: 12}}>{label}</div>
    </div>
  );
};

const LineDraw: React.FC<{points: [number, number][]}> = ({points}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, 45], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const d = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
  return (
    <svg viewBox="0 0 1400 500" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
      <path d={d} pathLength={1} fill="none" stroke="#3D6BF5" strokeWidth={10}
        strokeDasharray={1} strokeDashoffset={1 - progress} strokeLinecap="round" />
    </svg>
  );
};

export const DataChart: React.FC<DataChartProps> = (props) => {
  const {fps} = useVideoConfig();
  const at = (s: number) => Math.round(s * fps);
  const max = Math.max(...props.bars.map((b) => b.value));
  return (
    <AbsoluteFill style={{backgroundColor: '#F6F1E7', fontFamily: 'Noto Sans KR', color: '#0E1A2B'}}>
      <Sequence from={0} durationInFrames={at(2)}><Title {...props} /></Sequence>
      <Sequence from={at(2)} durationInFrames={at(4)}>{/* 막대 7개 <Bar /> */}</Sequence>
      <Sequence from={at(6)} durationInFrames={at(4)}><LineDraw points={props.linePoints} /></Sequence>
      <Sequence from={at(10)} durationInFrames={at(4)}><RankShift data={props.rank} /></Sequence>
      <Sequence from={at(14)} durationInFrames={at(2)}><Callout value={max} text={props.takeaway} source={props.source} /></Sequence>
    </AbsoluteFill>
  );
};
```

## 만들기 순서 (Windows PowerShell)
1. `/remotion-data-chart` + 숫자·제목·출처를 한 줄로 입력한다. (개수가 많으면 `sample-data.json` 같은 파일로 줘도 된다)
2. 에이전트가 `src/DataChart.tsx`와 `src/Root.tsx` 등록을 만든다.
3. `npm run dev` 로 막대 라벨 겹침·마지막 프레임을 확인한다.
4. `npx remotion render DataChart out\chart.mp4` 로 뽑는다.
5. 값만 바꿀 때: `npx remotion render DataChart out\chart.mp4 --props=.\props.json`

## 품질 체크리스트
- [ ] 막대 개수·값·단위가 입력과 같고, 축이 0에서 시작한다
- [ ] 모든 막대가 0 → 값까지 실제로 자란다(초기 프레임 0 높이)
- [ ] 순위 변동에서 막대 라벨과 순위 배지가 겹치지 않는다
- [ ] 값 라벨이 막대 위로 넘치거나 서로 겹치지 않는다 (최대값 라벨 포함)
- [ ] 출처·기간이 화면에 보인다
- [ ] 16초(480프레임)·30fps·1920×1080로 렌더된다

## 복붙 프롬프트 예시 2개

**예시 1 — 월별 막대 + 선 + 콜아웃**
```
/remotion-data-chart 16초 16:9 차트 영상 만들어줘. 제목 "월별 신규 구독자 수", 부제 "단위: 명 · 2026년", 출처 "자체 집계".
막대 5개: 1월 32 · 2월 48 · 3월 41 · 4월 76 · 5월 92 — 5월만 노란색으로 강조.
선 차트는 같은 값 추이로 6~10초에 그려지고, 10~14초에 4월·5월 순위가 2위·1위로 바뀌는 순위 변동.
마지막 2초 콜아웃: "5월 92명, 4월보다 +21%". 밝은 크림 배경, 파란 막대.
```

**예시 2 — 순위 변동 중심**
```
/remotion-data-chart 14초 순위 변동 차트 만들어줘. 주제 "국내 AI 서비스 인기 1~5위".
3월 순위: A 1 · B 2 · C 3 · D 4 · E 5. 6월 순위: C 1 · A 2 · E 3 · B 4 · D 5.
막대가 3월 자리에서 6월 자리로 미끄러지게, 순위 배지 1~5가 함께 교체.
배경 어두운 네이비(#0E1B2E), 1위는 노란색. 하단에 "출처 · 자체 조사, 2026년 6월".
```
