---
name: remotion-cardnews-motion
description: Remotion(React)으로 카드뉴스 슬라이드 5~8장을 자동 전환하는 모션 영상(1:1, 1080×1080, 30fps, 13~20초)을 만드는 스킬. 슬라이드별 킥커·제목·본문 불릿·번호 칩과 fade/slide/wipe 전환을 TransitionSeries로 구성하고 Composition ID CardNews로 렌더한다. "카드뉴스 영상으로", "카드뉴스 모션", "슬라이드 자동 넘김", "1:1 카드 영상" 요청이 나오면 사용한다.
---

# remotion-cardnews-motion — 카드뉴스 → 모션 영상

카드뉴스 5~8장을 받아 **장당 3초 · 자동 전환**되는 1:1 모션 영상을 만든다.

## 언제 쓰나
- "이 카드뉴스를 영상으로", "카드 6장이 슬라이드처럼 넘어가게"
- 정리된 텍스트(표지·본문 3~5장·CTA)를 1:1 피드 영상으로 만들 때

## 출력 규격

| 항목 | 기본값 | 비고 |
|---|---|---|
| 해상도 · 화면비 | **1080×1080 · 1:1** | 세로 4:5 요청 시 `1080×1350` |
| fps | **30fps** | |
| 길이 | **15초 = 450프레임** (6장 × 3초 − 전환 0.6초 × 5) | 5장 = 375f, 8장 = 615f |
| 컴포지션 ID | **`CardNews`** | `src/Root.tsx`에 등록 |
| 파일 | `src/CardNews.tsx` | 컴포넌트 `CardNews`, props 타입 `CardNewsProps` |
| 출력 | `out\cardnews.mp4` (H.264) | `npx remotion render CardNews out\cardnews.mp4` |
| 폰트 | Noto Sans KR 700·800·900 | 제목 76~92px, 본문 38~44px |

## 슬라이드 문법 (장당 3초 = 90프레임, 전환 0.6초 = 18프레임)
- **표지(1장)**: 큰 제목 + 부제 + `01 / 06` 번호 칩
- **본문(2~N-1장)**: 킥커 → 제목 → 불릿 2~3줄(앞에 체크·번호 아이콘) → 시각 블록(색 면·사진 자리)
- **요약/CTA(마지막 장)**: 한 줄 정리 + "저장·공유" 또는 주소 자리
- 상단에 **진행 세그먼트 바**(장 수만큼 칸, 현재 장만 채움)
- 레이아웃은 A(제목 위) / B(좌 텍스트·우 블록) / C(큰 숫자) 중 섞어 지루하지 않게

## 구성 씬 (6장 기준 · 30fps · 장당 90f · 전환 18f)

| 장 | 내용 | 레이아웃 | 전환 (다음 장으로) |
|---|---|---|---|
| 1 · 0:00–0:03 | 표지 — 제목 + 부제 + 번호 칩 01/06 | 큰 제목 | `fade` |
| 2 · 0:02.4–0:05.4 | 본문 ① | A (제목 위 · 불릿 아래) | `slide`(왼쪽에서) |
| 3 · 0:04.8–0:07.8 | 본문 ② | B (좌 텍스트 · 우 블록) | `wipe` |
| 4 · 0:07.2–0:10.2 | 본문 ③ 큰 숫자 | C (숫자 강조) | `fade` |
| 5 · 0:09.6–0:12.6 | 본문 ④ | A | `slide`(오른쪽에서) |
| 6 · 0:12.0–0:15.0 | 요약 + CTA | CTA | 끝 |

> **총 길이 공식**: `durationInFrames = 장 수 × 90 − (장 수 − 1) × 18`.
> 6장이면 `6×90 − 5×18 = 450f(15초)`, 5장이면 `5×90 − 4×18 = 378f`, 8장이면 `8×90 − 7×18 = 594f`.
> 전환은 앞뒤 두 장이 겹쳐 재생되므로 이 공식만큼 타임라인이 짧아진다. 표의 시작 시각은 겹침을 포함한 대략값이다.

## Remotion 구현 원칙

1. **전환은 `@remotion/transitions`의 `TransitionSeries`** 로 만든다. 설치는 `npx remotion add @remotion/transitions`.
2. 각 장은 `<TransitionSeries.Sequence durationInFrames={90}>`, 사이에 `<TransitionSeries.Transition presentation={fade()} timing={springTiming({config: {damping: 200}, durationInFrames: 18})} />`.
3. **전환은 앞뒤 두 장이 겹쳐 재생되므로 타임라인이 짧아진다.** 총 프레임 = 장 길이 합 − (전환 수 × 전환 길이).
4. **장 안의 움직임은 로컬 프레임**: `useCurrentFrame()` + `spring()` + `interpolate()`. 제목은 아래에서 24px 올라오며 페이드 인, 불릿은 8프레임 간격으로.
5. **`AbsoluteFill`** 로 장 배경을 꽉 채우고, 4면 여백 72px. 제목 2줄 이내, 불릿 한 줄 22자 이내.
6. **사진이 있으면** `public\` 폴더에 두고 `staticFile()` + `<CanvasImage>`(이전 버전은 `<Img>`)로 깐다.
7. **애니메이션 없는 마지막 장 금지**: 요약 장에도 숫자·강조 밑줄 하나는 움직이게.
8. props는 `slides: Slide[]` 배열로 받는다(`eyebrow`, `title`, `bullets?`, `stat?`, `layout`, `accent`).

```tsx
// src/CardNews.tsx — 핵심 패턴
import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {TransitionSeries, springTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {wipe} from '@remotion/transitions/wipe';

const SLIDE = 90;      // 장당 3초
const TRANS = 18;      // 전환 0.6초

const SlideCard: React.FC<{slide: Slide; index: number; total: number}> = ({slide: s, index, total}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame, fps, config: {damping: 200}, durationInFrames: Math.round(0.6 * fps)});
  return (
    <AbsoluteFill style={{backgroundColor: s.bg ?? '#F6F1E7', padding: 72, color: '#0E1A2B'}}>
      <div style={{fontSize: 30, fontWeight: 800, color: '#3D6BF5'}}>{s.eyebrow}</div>
      <div style={{fontSize: 84, fontWeight: 900, lineHeight: 1.12, wordBreak: 'keep-all',
        opacity: p, translate: `0 ${(1 - p) * 24}px`}}>{s.title}</div>
      {/* 불릿·숫자 블록 … */}
      <div style={{position: 'absolute', right: 72, bottom: 56, fontSize: 30, fontWeight: 800}}>
        {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
      </div>
    </AbsoluteFill>
  );
};

export const CardNews: React.FC<CardNewsProps> = ({slides}) => (
  <TransitionSeries>
    {slides.map((s, i) => (
      <React.Fragment key={i}>
        {i > 0 && (
          <TransitionSeries.Transition
            presentation={i % 3 === 0 ? slide({direction: 'from-left'}) : i % 3 === 1 ? wipe({direction: 'from-left'}) : fade()}
            timing={springTiming({config: {damping: 200}, durationInFrames: TRANS})}
          />
        )}
        <TransitionSeries.Sequence durationInFrames={SLIDE}>
          <SlideCard slide={s} index={i} total={slides.length} />
        </TransitionSeries.Sequence>
      </React.Fragment>
    ))}
  </TransitionSeries>
);
// durationInFrames = slides.length * SLIDE - (slides.length - 1) * TRANS
// 6장 → 6*90 - 5*18 = 450f (15초)
```

## 만들기 순서 (Windows PowerShell)
1. `/remotion-cardnews-motion` + 장별 제목·불릿(또는 `slides.json`)을 입력한다.
2. 에이전트가 `src/CardNews.tsx` 생성 → `src/Root.tsx`에 `<Composition id="CardNews" width={1080} height={1080} fps={30} durationInFrames={…} />` 등록.
3. `npm run dev` 로 전환 중간 프레임(겹침)과 각 장의 마지막 프레임을 확인한다.
4. `npx remotion render CardNews out\cardnews.mp4` 로 뽑는다.
5. 필요하면: "3번 카드 숫자 크게", "전환을 전부 fade로".

## 품질 체크리스트
- [ ] 장 수 × 장 길이 − 전환 합 = `durationInFrames` (끝이 잘리지 않는다)
- [ ] 전환 중 두 장의 글자가 겹쳐 보이지 않는다 (배경색이 비슷하거나 fade면 OK)
- [ ] 각 장 제목 2줄 이내, 불릿 3줄 이하, 번호 칩이 본문과 겹치지 않는다
- [ ] 마지막 장에 CTA 또는 요약이 있고, 마지막 0.3초가 깔끔하다
- [ ] 1080×1080 · 30fps로 렌더된다 (4:5 요청이면 1080×1350)

## 복붙 프롬프트 예시 2개

**예시 1 — 6장 카드뉴스**
```
/remotion-cardnews-motion 카드뉴스 6장으로 1:1 15초 모션 영상 만들어줘. 장당 3초, 전환 0.5초 fade.
1장 표지: "하루 20분 공부법" / 부제 "꾸준함이 이기는 3가지 습관"
2장 "① 시간이 아니라 장소를 정하세요" 불릿: "같은 카페·같은 자리", "책상은 책만 올려두기"
3장 "② 20분은 짧아도 매일" 불릿: "타이머 20분", "끝나면 체크 표시"
4장 큰 숫자: "20분 × 30일 = 10시간"
5장 "③ 어제 배운 것을 오늘 한 줄로" 불릿: "한 줄 요약", "다음 날 첫 3분 복습"
6장 CTA: "오늘부터 20분 시작하기" + "저장 · 공유".
배경 크림, 포인트 파랑, 제목 Noto Sans KR 900.
```

**예시 2 — 8장 + 사진 한 장**
```
/remotion-cardnews-motion slides.json 파일로 카드뉴스 8장 모션 영상을 만들어줘. 1080×1080, 30fps, 장당 2.5초.
전환은 번갈아가며 slide(왼쪽) → wipe → fade. 2번 카드에는 public\photo.jpg를 <CanvasImage>로 깔아줘.
상단에 8칸 진행 바, 오른쪽 아래 번호 칩 01/08 꼭 넣어줘. 마지막 장 "더 알고 싶으면 저장" 버튼 펄스.
```
