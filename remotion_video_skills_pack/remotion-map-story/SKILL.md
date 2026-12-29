---
name: remotion-map-story
description: Remotion(React)으로 지도·동선 스토리 영상(16:9, 1920×1080, 30fps, 15~25초)을 만드는 스킬. 고정 지도 이미지 위에서 위치 줌인, 경로 드로잉과 이동 마커, 사건 핀과 말풍선, 거리·시간 아웃트로를 구성하고 Composition ID MapStory로 렌더한다. "지도 영상", "동선 스토리", "경로 애니메이션", "위치 줌인", "핀·말풍선 지도" 요청이 나오면 사용한다.
---

# remotion-map-story — 지도 · 동선 스토리 영상

지도 위에 **출발 핀 → 줌인 → 경로 드로잉 → 사건 핀·말풍선 → 거리·시간**을 그리는 18초 스토리 영상을 만든다.

## 언제 쓰나
- "출발지에서 도착지까지 경로를 지도 영상으로", "가게 위치 안내 영상", "사건 현장을 지도로 설명"
- 좌표·주소 몇 개로 위치와 이동을 보여 주는 15~25초 영상이 필요할 때

## 출력 규격

| 항목 | 기본값 | 비고 |
|---|---|---|
| 해상도 · 화면비 | **1920×1080 · 16:9** | 세로 지도가 필요하면 `1080×1920` |
| fps | **30fps** | |
| 길이 | **18초 = 540프레임** | 15초 = 450프레임 · 25초 = 750프레임 |
| 컴포지션 ID | **`MapStory`** | `src/Root.tsx`에 등록 |
| 파일 | `src/MapStory.tsx` | 컴포넌트 `MapStory`, props 타입 `MapStoryProps` |
| 출력 | `out\map.mp4` (H.264) | `npx remotion render MapStory out\map.mp4` |
| 지도 이미지 | `public\map.png` | 저작권 표시 지킬 것 · OSM이면 `© OpenStreetMap contributors` |

## 지도 이미지 준비 (인터넷 없이 가장 안정적)
1. 화면비와 같은 비율(16:9)로 지도 이미지를 저장해 `public\map.png`에 둔다. (1080p 렌더면 최소 1920×1080)
2. `props.mapSize = {width, height}`(원본 px)와 각 지점의 `x, y`(원본 px 좌표)를 함께 적는다.
3. 화면 좌표 = `x / mapSize.width × 100%`. 줌인·카메라는 지도 레이어 전체에 `scale` + `translate`를 건다.
4. 지도 타일을 직접 불러오는 경우(선택): `@maplibre/maplibre-gl` 없이도 정적 이미지로 충분하다. 타일을 쓰면 제공처 이용 약관·출처 표기를 지킨다.

## 구성 씬 (18초 기준 · 30fps)

| 시간 | 프레임 | 씬 | 화면에 나오는 것 | 구현 포인트 |
|---|---|---|---|---|
| 0:00–0:03 | 0–90 | ① 전체 지도 | 지도 전체 + 제목 칩, 살짝 줌 아웃(1.08 → 1.0) | `scale` `interpolate`(Easing.out) |
| 0:03–0:06 | 90–180 | ② 출발 핀 + 줌인 | 핀 1이 위에서 떨어지고 말풍선 "출발 · ○○" | 핀 `spring` translateY −80→0, 카메라 `scale` 1.0→1.7 (핀 중심) |
| 0:06–0:13 | 180–390 | ③ 경로 드로잉 | 파란 경로가 출발→도착으로 그려지고 이동 마커가 따라감 | `evolvePath(d, progress)` + `getPointAtLength` — 카메라는 마커를 화면 중앙에 고정 |
| 0:13–0:17 | 390–510 | ④ 사건 핀 · 말풍선 | 핀 2·3이 `spring`로 튀고 말풍선(제목 + 시간) 표시 | 핀 · 말풍선은 `Sequence`로 0.6초 간격, 말풍선 꼬리는 CSS 삼각형 |
| 0:17–0:18 | 510–540 | ⑤ 아웃트로 | "총 4.2km · 도보 52분" + 지도 출처 | 거리·시간은 props 값 그대로, 출처 18px 이상 |

## Remotion 구현 원칙

1. **모든 움직임은 `useCurrentFrame()` + `interpolate()` + `spring()`**, 씬 경계는 `Sequence`. CSS `animation`/`transition` 금지.
2. **경로 드로잉은 `@remotion/paths`** 를 쓴다: `npx remotion add @remotion/paths` → `evolvePath(pathD, progress)`(그려진 부분만 path로), `getLength(pathD)`, `getPointAtLength(pathD, progress × length)`(마커 위치).
3. **경로 좌표는 props의 `route: [number, number][]`**(지도 원본 px)를 이어 `M … L …` 문자열로 만든다. 점이 적으면 곡선 대신 직선도 좋다.
4. **카메라는 지도 레이어에 `scale`·`translate`** 로 건다. 마커를 중앙에 두려면 `translate = (화면중심 − 마커좌표) × scale`. `transformOrigin: '0 0'`.
5. **핀은 컴포넌트로 재사용**: 원형 배지 + 아래 꼬리, `spring({damping: 12})` 로 튀어나오게. 핀 좌표에 맞춰 절대 위치.
6. **말풍선**은 핀 위쪽에 `translate: '0 -100%'`, `backgroundColor: '#fff'`, 글자 `#0E1A2B`, 그림자. 화면 밖으로 나가지 않게 최대 너비 360px.
7. **지도 가독성**: 지도 레이어 위에 `rgba(14,26,43,.18)` 딤을 한 겹 깔고, 경로는 10px 파랑(`#3D6BF5`) + 흰 테두리 4px, 마커는 노란 원.
8. **수치 정직성**: 거리·소요 시간·장소 이름은 props에 있는 것만 쓴다. 지도 출처는 지도 제공처 표기를 그대로 적는다.

```tsx
// src/MapStory.tsx — 핵심 패턴
import React from 'react';
import {
  AbsoluteFill, Sequence, CanvasImage, staticFile,
  Easing, interpolate, spring, useCurrentFrame, useVideoConfig,
} from 'remotion';
import {evolvePath, getLength, getPointAtLength} from '@remotion/paths';

const Route: React.FC<{d: string; progress: number}> = ({d, progress}) => {
  const {strokeDasharray, strokeDashoffset} = evolvePath(progress, d);  // progress 0 → 1
  const pt = getPointAtLength(d, Math.min(1, progress) * getLength(d));  // 마커 위치
  return (
    <svg viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
      <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={18} strokeLinecap="round" opacity={0.9}
        strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset} />
      <path d={d} fill="none" stroke="#3D6BF5" strokeWidth={10} strokeLinecap="round"
        strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset} />
      <circle cx={pt.x} cy={pt.y} r={22} fill="#FFD43B" stroke="#0E1A2B" strokeWidth={6} />
    </svg>
  );
};

export const MapStory: React.FC<MapStoryProps> = (props) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const at = (s: number) => Math.round(s * fps);
  // ③ 경로 드로잉(6~13초): progress 0 → 1
  const draw = interpolate(frame, [at(6), at(13)], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic),
  });
  const cam = interpolate(frame, [at(3), at(6)], [1, 1.7], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic),
  });
  return (
    <AbsoluteFill style={{backgroundColor: '#DDE9D8'}}>
      <AbsoluteFill style={{scale: cam, transformOrigin: '0 0'}}>
        <CanvasImage src={staticFile('map.png')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        <Sequence from={at(6)} durationInFrames={at(7)}>
          <Route d={props.routeD} progress={draw} />
        </Sequence>
      </AbsoluteFill>
      {/* 핀·말풍선·아웃트로는 각각 Sequence로 */}
      <Sequence from={at(3)} durationInFrames={at(3)}><Pin x={props.start.x} y={props.start.y} label="출발" /></Sequence>
      <Sequence from={at(17)} durationInFrames={at(1)}><Outro {...props.outro} /></Sequence>
    </AbsoluteFill>
  );
};
```

> `evolvePath(progress, path)`는 `@remotion/paths`에서 `<path>`에 그대로 넣을 `{strokeDasharray, strokeDashoffset}`을 돌려준다. `getPointAtLength(d, length)`는 v4.0.498부터 경로 길이보다 큰 값을 넘기면 `null`을 돌려주므로 `Math.min(1, progress)`로 진행률을 잘라 준다.

## 만들기 순서 (Windows PowerShell)
1. 지도 이미지를 `public\map.png`에 넣고, `/remotion-map-story` + 출발·도착 좌표·중간 핀·경로 좌표를 입력한다.
2. 에이전트가 `src/MapStory.tsx` 생성 → `src/Root.tsx`에 `<Composition id="MapStory" width={1920} height={1080} fps={30} durationInFrames={540} />` 등록.
3. `npm run dev` 로 줌인 중심·핀 위치·말풍선이 화면 밖으로 나가지 않는지 확인.
4. `npx remotion render MapStory out\map.mp4` 로 뽑는다.
5. 필요하면: "카메라 속도 느리게", "핀 3개 더", "마지막에 거리 대신 시간만".

## 품질 체크리스트
- [ ] 핀·경로·말풍선이 지도 좌표에 정확히 얹힌다 (좌표 원본 px 기준)
- [ ] 경로가 그려진 부분과 이동 마커 위치가 같은 진행률을 쓴다
- [ ] 줌인·카메라 이동이 0초·마지막 프레임에서 튀지 않는다 (clamp)
- [ ] 말풍선·라벨이 화면 밖으로 잘리지 않는다
- [ ] 거리·시간이 props와 일치하고, 지도 출처가 보인다
- [ ] 1920×1080 · 30fps · 18초로 렌더된다

## 복붙 프롬프트 예시 2개

**예시 1 — 출발 → 도착 동선 18초**
```
/remotion-map-story 18초 지도 스토리 만들어줘. 1920×1080, 30fps.
지도 이미지 public\map.png (1920×1080). 출발 "강남역" (x 420, y 760) → 도착 "한강공원" (x 1480, y 330).
경로 좌표: (420,760) (620,680) (840,640) (1040,520) (1240,430) (1480,330).
0~3초 전체 지도, 3~6초 출발 핀 + 줌인 1.7배, 6~13초 경로 드로잉과 이동 마커(노란 원), 13~17초 핀 2개 추가 — "중간 휴식 · 15:30" 말풍선, 마지막 1초 "총 4.2km · 도보 52분" + "© OpenStreetMap contributors".
```

**예시 2 — 사건 현장 3곳 스토리**
```
/remotion-map-story 20초 지도 스토리 만들어줘. 세로 1080×1920.
지도 public\map_vertical.png, 핀 3곳: "첫 목격 (x 220, y 520) 20:10", "이동 경로 (x 520, y 800) 20:18", "도착 (x 830, y 1220) 20:24".
2번 핀에서 말풍선 "검은 가방 · 택시 탈 것 같음", 3번 핀으로 경로 드로잉.
카메라는 2번 핀으로 천천히 줌인(1.5배), 마지막에 "총 3.4km · 차로 11분".
```
