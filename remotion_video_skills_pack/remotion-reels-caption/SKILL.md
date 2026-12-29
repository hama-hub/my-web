---
name: remotion-reels-caption
description: Remotion(React)으로 릴스·쇼츠·틱톡 세로 영상(9:16, 1080×1920, 30fps, 10~20초)을 만드는 스킬. 첫 3초 후킹 문구, 단어별 노란 강조 자막, 페이오프, 저장·팔로우 CTA를 구성하고 Composition ID ReelsCaption로 렌더한다. "릴스 만들어줘", "쇼츠 세로 영상", "세로 자막 영상", "첫 3초 후킹", "단어 강조 자막" 요청이 나오면 사용한다.
---

# remotion-reels-caption — 릴스 · 쇼츠 세로 자막 영상 (9:16)

세로 화면에서 **첫 3초 후킹 → 단어별 강조 자막 → 한 줄 정리 → CTA**로 흐르는 15초 영상을 만든다.

## 언제 쓰나
- "릴스 15초 만들어줘", "쇼츠 자막 영상", "틱톡 세로 영상"
- 짧은 글·대본(.srt 또는 문장)을 **단어 강조 자막**으로 세로 영상화할 때

## 출력 규격

| 항목 | 기본값 | 비고 |
|---|---|---|
| 해상도 · 화면비 | **1080×1920 · 9:16** | |
| fps | **30fps** | |
| 길이 | **15초 = 450프레임** | 10초 = 300프레임, 20초 = 600프레임 |
| 컴포지션 ID | **`ReelsCaption`** | `src/Root.tsx`에 등록 |
| 파일 | `src/ReelsCaption.tsx` | 컴포넌트 `ReelsCaption`, props 타입 `ReelsCaptionProps` |
| 출력 | `out\reel.mp4` (H.264) | `npx remotion render ReelsCaption out\reel.mp4` |
| 폰트 | Noto Sans KR 700·900 | 자막 64~76px, 후킹 96~120px |

## 안전 영역 (플랫폼 UI에 가리지 않게)
- 위 **220px**, 아래 **320px**은 플랫폼 버튼·캡션 영역으로 비워 둔다.
- 자막 블록은 화면 높이 **56~74%** 위치, 한 번에 **2줄 이내**.
- 한 줄에 **7~9단어** 이하. 넘으면 장면(Sequence)을 나눈다.
- 좌우 여백 72px 이상.

## 구성 씬 (15초 기준 · 30fps)

| 시간 | 프레임 | 씬 | 화면에 나오는 것 | 구현 포인트 |
|---|---|---|---|---|
| 0:00–0:03 | 0–90 | ① 후킹 (첫 3초) | 큰 문구 2~3줄, 핵심 단어 노란 강조, 상단 진행 바 | 첫 프레임부터 보이게(페이드 인 없이), 단어마다 `spring`으로 0.6→1 팝인, 배경은 그라데이션 + 큰 반투명 키워드 |
| 0:03–0:12 | 90–360 | ② 단어 강조 자막 | 말하는 단어가 하나씩 노란 박스로 강조 | `words[{text, start, end}]`의 `start ≤ t < end`일 때만 `scale 1.08` + `#FFD43B` 배경, 나머지는 흰 글자 |
| 0:12–0:13.5 | 360–405 | ③ 페이오프 | 핵심 한 줄을 큰 글씨로 | 배경 딤 + 문장 `translate` 상승 |
| 0:13.5–0:15 | 405–450 | ④ CTA | "저장 · 팔로우" 알약 버튼 펄스 | `spring` 반복은 `Math.sin(frame / 8)` 대신 `frame % 30` 리셋으로(결정적) |

## Remotion 구현 원칙

1. **`useCurrentFrame()` + `interpolate()` + `spring()`** 으로만 움직인다. CSS `animation`/`transition` 금지.
2. **장면 경계는 `Sequence`로** 자른다. 각 씬 컴포넌트의 `useCurrentFrame()`은 0부터 다시 시작한다.
3. **단어 타이밍은 초 단위 props로 받는다.** `frame / fps`가 `word.start`~`word.end` 사이일 때 강조하고, 씬 시작 시각을 빼먹지 않는다.
4. **`AbsoluteFill`** 배경 레이어 → 씬 레이어 → 자막 레이어 → 상단 진행 바 순서로 겹친다.
5. **후킹은 첫 프레임(0f)부터 완성된 화면**으로 시작한다. 3초 안에 화면이 2번 이상 바뀌면 이탈한다.
6. **폰트는 `@remotion/google-fonts/NotoSansKR`** `loadFont('normal', {weights: ['700', '900']})` 또는 로컬 폰트(`@remotion/fonts`의 `loadFont`).
7. **SRT를 받으면** `@remotion/captions`의 `parseSrt`·`createTikTokStyleCaptions`로 `pages`를 만들고, 각 페이지의 단어 중 현재 단어만 강조한다. 패키지는 `npx remotion add @remotion/captions` 또는 `npm i @remotion/captions`.
8. **자막은 `textShadow: '0 4px 16px rgba(0,0,0,.65)'`** 로 배경 위에서도 읽히게. 강조 박스 안 글자는 `#0E1A2B`.

```tsx
// src/ReelsCaption.tsx — 핵심 패턴
import React from 'react';
import {
  AbsoluteFill, Sequence,
  interpolate, spring, useCurrentFrame, useVideoConfig,
} from 'remotion';

type Word = {text: string; start: number; end: number};   // 초 단위

const CaptionLine: React.FC<{words: Word[]; sceneStart: number}> = ({words, sceneStart}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = sceneStart + frame / fps;
  return (
    <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 14px', padding: '0 72px'}}>
      {words.map((w, i) => {
        const on = t >= w.start && t < w.end;
        const pop = spring({frame: frame - Math.round((w.start - sceneStart) * fps), fps, config: {damping: 12}});
        return (
          <span key={i} style={{
            fontSize: 68, fontWeight: 900, lineHeight: 1.2, borderRadius: 12, padding: '2px 10px',
            color: on ? '#0E1A2B' : '#FFFFFF',
            backgroundColor: on ? '#FFD43B' : 'transparent',
            scale: on ? interpolate(pop, [0, 1], [0.9, 1.08], {extrapolateRight: 'clamp'}) : 1,
            textShadow: on ? 'none' : '0 4px 16px rgba(0,0,0,.65)',
          }}>{w.text}</span>
        );
      })}
    </div>
  );
};

export const ReelsCaption: React.FC<ReelsCaptionProps> = (props) => {
  const {fps} = useVideoConfig();
  const at = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{backgroundColor: '#171436', fontFamily: 'Noto Sans KR'}}>
      <Sequence from={0} durationInFrames={at(3)}><Hook hook={props.hook} /></Sequence>
      <Sequence from={at(3)} durationInFrames={at(9)}>
        <CaptionLine words={props.words} sceneStart={3} />
      </Sequence>
      <Sequence from={at(12)} durationInFrames={at(1.5)}><Payoff text={props.payoff} /></Sequence>
      <Sequence from={at(13.5)} durationInFrames={at(1.5)}><CTA text={props.cta ?? '저장 · 팔로우'} /></Sequence>
    </AbsoluteFill>
  );
};
```

## 만들기 순서 (Windows PowerShell)
1. `/remotion-reels-caption` + 후킹 문구·본문·단어 타이밍(또는 `.srt` 경로)을 입력한다.
2. 에이전트가 `src/ReelsCaption.tsx` 생성 → `src/Root.tsx`에 `<Composition id="ReelsCaption" width={1080} height={1920} fps={30} durationInFrames={450} />` 등록.
3. `npm run dev` 로 0프레임(후킹)·강조 순간·마지막 프레임을 확인한다.
4. `npx remotion render ReelsCaption out\reel.mp4` 로 뽑는다.
5. 필요하면: "자막 글자 10% 키워줘", "강조 단어 색을 민트로 바꿔줘".

## 품질 체크리스트
- [ ] 첫 프레임(0f)에 후킹 문구가 이미 보인다 (검은 화면 없음)
- [ ] 강조 단어는 정확히 한 단어씩, 두 단어가 동시에 켜지지 않는다
- [ ] 위 220px · 아래 320px 안전 영역에 자막·버튼이 들어가지 않는다
- [ ] 한 장면 자막이 2줄을 넘거나 단어가 잘리지 않는다
- [ ] 마지막 프레임이 다음 루프로 자연스럽게 이어진다
- [ ] 1080×1920 · 30fps · 15초로 렌더된다

## 복붙 프롬프트 예시 2개

**예시 1 — 문장으로 주기 (15초)**
```
/remotion-reels-caption 15초 9:16 릴스 만들어줘.
후킹(0~3초): "왜 이 영상, 3초면 끝?" — "3초"를 노란 강조, 첫 프레임부터 보이게.
본문(3~12초), 단어 타이밍: "오늘의(3.0~3.5) 핵심은(3.5~4.0) 자막(4.0~4.6) 입니다(4.6~5.2) / 자막은(5.4~5.9) 한(5.9~6.2) 단어씩(6.2~6.9) 튀어야(6.9~7.5) 됩니다(7.5~8.1) / 강조는(8.3~8.8) 노란(8.8~9.3) 박스로(9.3~9.9) 한(9.9~10.2) 단어만(10.2~10.9) / 나머지는(11.1~11.7) 흰색(11.7~12.0) 그대로(12.0~12.4)"
페이오프(12~13.5초): "한 단어씩, 눈에 꽂히게." CTA(13.5~15초): "저장 · 팔로우".
배경 보라-네이비 그라데이션, 자막 68px Noto Sans KR 900.
```

**예시 2 — SRT 자막 파일로 주기**
```
/remotion-reels-caption 이 .srt 파일을 단어 강조 자막으로 만들어줘: public\captions.srt
9:16 1080×1920, 30fps, 18초. 첫 3초는 후킹 문구 "이거 모르면 손해"로 시작하고, 4초부터 SRT 자막을 한 단어씩 노란 박스로 강조.
마지막 2초 "저장하고 다시 보기" 알약 버튼 펄스. 아래 320px 안전 여백은 비워줘.
```
