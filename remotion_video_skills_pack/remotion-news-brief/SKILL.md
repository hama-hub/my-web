---
name: remotion-news-brief
description: Remotion(React)으로 뉴스 브리핑·속보 영상(16:9, 1920×1080, 30fps, 20~30초)을 만드는 스킬. 오프닝 타이틀, 헤드라인 스택, 핵심 수치 카드, 본문 브리핑, 출처·엔드카드를 구성하고 Composition ID NewsBrief로 렌더한다. "뉴스 브리핑 영상", "속보 영상", "뉴스 인트로", "헤드라인 영상", "16:9 뉴스 포맷" 요청이 나오면 사용한다.
---

# remotion-news-brief — 뉴스 브리핑 · 속보 영상 (16:9)

뉴스 문장과 수치를 받아 **오프닝 → 헤드라인 → 핵심 수치 → 본문 → 출처** 순서로 흐르는 16:9 브리핑 영상을 만든다.

## 언제 쓰나
- "뉴스 브리핑 영상 만들어줘", "속보 영상", "아침 뉴스 3줄을 영상으로"
- 16:9 가로 화면으로 헤드라인 + 자막 바 + 출처가 있는 뉴스 포맷이 필요할 때

## 출력 규격

| 항목 | 기본값 | 비고 |
|---|---|---|
| 해상도 · 화면비 | **1920×1080 · 16:9** | 세로 요청 시 `1080×1920`으로 바꾼다 |
| fps | **30fps** | |
| 길이 | **24초 = 720프레임** | 15초 속보 = 450프레임, 30초 = 900프레임 |
| 컴포지션 ID | **`NewsBrief`** | `src/Root.tsx`에 등록 |
| 파일 | `src/NewsBrief.tsx` | 컴포넌트 `NewsBrief`, props 타입 `NewsBriefProps` |
| 출력 | `out\news.mp4` (H.264) | `npx remotion render NewsBrief out\news.mp4` |
| 폰트 | Noto Sans KR 700·900 | `@remotion/google-fonts/NotoSansKR` 또는 로컬 폰트 |

## 구성 씬 (24초 기준 · 30fps)

| 시간 | 프레임 | 씬 | 화면에 나오는 것 | 구현 포인트 |
|---|---|---|---|---|
| 0:00–0:02.5 | 0–75 | ① 오프닝 타이틀 | `BREAKING` / `뉴스 브리핑` 킥커, 날짜, 큰 타이틀 | 왼쪽에서 `translate` + `spring`, 배경 위 빨간 바 1줄 |
| 0:02.5–0:08 | 75–240 | ② 헤드라인 스택 | 메인 헤드라인 1개(2줄 이내) + 서브 헤드라인 3개 | `Sequence`로 1.2초 간격 등장, 번호 배지 01·02·03 |
| 0:08–0:14 | 240–420 | ③ 핵심 수치 카드 | 숫자 카드 3개(값·단위·라벨) | 0 → 값 카운트업 `interpolate` + `Easing.out(Easing.cubic)` |
| 0:14–0:20 | 420–600 | ④ 본문 브리핑 | 핵심 포인트 2~3줄, 하단 진행 점 | 한 줄씩 `spring`으로 슬라이드 인, 이전 줄은 흐리게 |
| 0:20–0:24 | 600–720 | ⑤ 출처 · 엔드카드 | `출처 · ○○부 · ○○청`, 날짜, 로고 자리, 페이드 아웃 | 출처는 반드시 표기, 마지막 12프레임 `opacity` 1→0 |

## Remotion 구현 원칙

1. **모든 움직임은 `useCurrentFrame()`으로 계산한다.** CSS `animation`/`transition`은 렌더에 반영되지 않으므로 쓰지 않는다.
2. **`Sequence`로 씬을 나눈다.** `Sequence` 안의 `useCurrentFrame()`은 0부터 다시 시작하므로 씬별 컴포넌트는 자기 로컬 프레임으로 애니메이션한다.
3. **등장은 `spring()`, 구간 보간은 `interpolate()` + `extrapolateLeft/Right: 'clamp'`.**
4. **`AbsoluteFill`을 최상위 배경으로 두고** 각 레이어는 절대 위치(`position: 'absolute'`)로 겹친다.
5. **초 → 프레임 변환은 `useVideoConfig()`의 `fps`로 한다.** 예: `Math.round(2.5 * fps)`.
6. **글자는 `wordBreak: 'keep-all'`**, 제목은 최대 2줄, 안전 여백은 화면 가장자리에서 5%(96px·54px) 이상 둔다.
7. **숫자 포맷은 `value.toLocaleString('ko-KR')`.** props에 없는 사실(수치·날짜·출처)을 지어내지 않는다.
8. props는 `defaultProps` 스키마로 받는다(타입 `NewsBriefProps`). `src/Root.tsx`에 아래처럼 등록한다.

```tsx
// src/Root.tsx — 등록 예시
import {Composition} from 'remotion';
import {NewsBrief, type NewsBriefProps} from './NewsBrief';
import sample from './news-brief.sample.json';

const defaultProps: NewsBriefProps = sample;

<Composition
  id="NewsBrief"
  component={NewsBrief}
  width={1920}
  height={1080}
  fps={30}
  durationInFrames={720}
  defaultProps={defaultProps}
/>;
```

```tsx
// src/NewsBrief.tsx — 핵심 패턴
import React from 'react';
import {
  AbsoluteFill, Sequence, Easing,
  interpolate, spring, useCurrentFrame, useVideoConfig,
} from 'remotion';

const Headline: React.FC<{text: string}> = ({text}) => {
  const frame = useCurrentFrame();                  // Sequence 안 = 씬 로컬 프레임
  const {fps} = useVideoConfig();
  const p = spring({frame, fps, config: {damping: 200}, durationInFrames: Math.round(0.8 * fps)});
  return (
    <div style={{
      opacity: interpolate(p, [0, 1], [0, 1]),
      translate: `0 ${interpolate(p, [0, 1], [48, 0])}px`,
      fontSize: 108, fontWeight: 900, lineHeight: 1.12, wordBreak: 'keep-all',
    }}>{text}</div>
  );
};

const CountUp: React.FC<{value: number; suffix?: string}> = ({value, suffix = ''}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const n = Math.round(interpolate(frame, [0, Math.round(0.9 * fps)], [0, value], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic),
  }));
  return <span>{n.toLocaleString('ko-KR')}{suffix}</span>;
};

export const NewsBrief: React.FC<NewsBriefProps> = (props) => {
  const {fps} = useVideoConfig();
  const at = (sec: number) => Math.round(sec * fps);
  return (
    <AbsoluteFill style={{backgroundColor: '#0B1526', color: '#fff', fontFamily: 'Noto Sans KR'}}>
      <Sequence from={0} durationInFrames={at(2.5)}><Opening {...props} /></Sequence>
      <Sequence from={at(2.5)} durationInFrames={at(5.5)}><HeadlineStack {...props} /></Sequence>
      <Sequence from={at(8)} durationInFrames={at(6)}><StatCards stats={props.stats} /></Sequence>
      <Sequence from={at(14)} durationInFrames={at(6)}><TalkingPoints points={props.points} /></Sequence>
      <Sequence from={at(20)} durationInFrames={at(4)}><SourceEnd sources={props.sources} dateLabel={props.dateLabel} /></Sequence>
    </AbsoluteFill>
  );
};
```

### 기본 디자인 토큰
- 배경 `#0B1526`(네이비) · 속보 포인트 `#E0423A`(빨강) · 보조 `#3D6BF5` · 강조 숫자 `#FFD43B`
- 하단 자막 바(로어서드) 높이 88px, 배경 `#0E1B2E` 94%, 왼쪽에 빨간 8px 세로 바
- 출처 칩: `출처 · 기관명` 24px, `#B8C8E6`

## 만들기 순서 (Windows PowerShell)
1. 프로젝트 폴더에서 Claude Code를 열고 `/remotion-news-brief` + 요청 한 줄을 입력한다.
2. 에이전트가 `src/NewsBrief.tsx` 생성 → `src/Root.tsx`에 `<Composition id="NewsBrief" … />` 등록.
3. `npm run dev` 로 Studio를 열어 첫 프레임·마지막 프레임·한글 줄바꿈을 확인한다.
4. `npx remotion render NewsBrief out\news.mp4` 로 뽑는다.
5. 필요하면 프롬프트 한 줄로 수정: "헤드라인 글자 20% 줄여줘", "수치 카드 2초 늦춰줘".

## 품질 체크리스트
- [ ] 헤드라인 2줄 이내, 화면 밖으로 잘린 글자 없음 (`wordBreak: 'keep-all'`)
- [ ] 출처가 마지막 4초에 화면에 보인다
- [ ] 숫자 단위(억 달러·% 등)와 부호(+/-)가 props와 일치한다
- [ ] 0초와 24초 프레임이 깨끗하게 시작·종료된다(페이드 인/아웃)
- [ ] 16:9 안전 여백 5% 이상, 하단 자막 바와 본문이 겹치지 않는다
- [ ] `npx remotion render` 결과가 1920×1080 · 30fps · 24초인지 확인

## 복붙 프롬프트 예시 2개

**예시 1 — 24초 아침 브리핑**
```
/remotion-news-brief 24초 16:9 뉴스 브리핑 만들어줘. 오늘 날짜 2026.12.23.
헤드라인 "AI 반도체 수출 역대 최대", 서브 3줄: "12월 1~20일 반도체 수출 87억 달러", "지난달 같은 기간보다 21% 증가", "HBM·D램 가격 상승이 이끌었다".
핵심 수치 카드 3개: 87억 달러(+21%), 3.4%(전체 수출 비중), 1위(수출 품목).
본문 포인트 3줄: "① 반도체가 20일 수출을 끌었다", "② HBM 비중이 처음 10%를 넘었다", "③ 3분기 연속 증가 흐름".
출처: 산업통상자원부, 관세청. 네이비 배경에 빨간 BREAKING 포인트, 제목은 노란 강조 한 단어.
```

**예시 2 — 15초 속보**
```
/remotion-news-brief 15초 속보 영상 만들어줘. 1920×1080, 30fps.
헤드라인 "서울 전역 호우특보", 서브 1줄 "시간당 50mm 이상 예상".
오프닝 0~2초에 빨간 BREAKING 바가 왼쪽에서 지나가고, 마지막 2초에 "출처 · 기상청" 표기.
수치 카드는 1개만: 50mm(시간당 예상 강수). 배경 네이비, 자막 바는 하단 고정.
```
