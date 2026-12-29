---
name: remotion-product-promo
description: Remotion(React)으로 제품·홍보 10~15초 광고 영상(16:9, 1920×1080, 30fps)을 만드는 스킬. 제품 후킹, 핵심 포인트 3개, 할인율 카운트업과 정가·판매가, CTA 버튼 펄스를 구성하고 Composition ID ProductPromo로 렌더한다. "제품 홍보 영상", "광고 15초", "할인 영상", "신제품 출시 영상", "CTA 강조" 요청이 나오면 사용한다.
---

# remotion-product-promo — 제품 · 홍보 10~15초 광고

제품 이름·핵심 포인트·가격을 받아 **후킹 → 포인트 3 → 할인 → CTA**로 흐르는 15초 광고를 만든다.

## 언제 쓰나
- "제품 홍보 영상 만들어줘", "신제품 출시 15초 광고", "할인 30% 강조 광고"
- 정가·판매가·핵심 포인트·주문 버튼까지 한 편에 담고 싶을 때

## 출력 규격

| 항목 | 기본값 | 비고 |
|---|---|---|
| 해상도 · 화면비 | **1920×1080 · 16:9** | 릴스용이면 `1080×1920` (같은 컴포넌트에서 width·height만 교체) |
| fps | **30fps** | |
| 길이 | **15초 = 450프레임** | 10초 = 300프레임 · 12초 = 360프레임 |
| 컴포지션 ID | **`ProductPromo`** | `src/Root.tsx`에 등록 |
| 파일 | `src/ProductPromo.tsx` | 컴포넌트 `ProductPromo`, props 타입 `ProductPromoProps` |
| 출력 | `out\promo.mp4` (H.264) | `npx remotion render ProductPromo out\promo.mp4` |
| 폰트 | Noto Sans KR 700·900 | 제품명 104~128px, 할인 숫자 220~300px |

## 구성 씬 (15초 기준 · 30fps)

| 시간 | 프레임 | 씬 | 화면에 나오는 것 | 구현 포인트 |
|---|---|---|---|---|
| 0:00–0:03 | 0–90 | ① 후킹 | `NEW` 태그, 제품명, 제품 이미지(또는 CSS 제품 박스) | 제품 카드가 `scale 0.9→1` + `spring`, 배경 원형이 퍼짐 |
| 0:03–0:08 | 90–240 | ② 핵심 포인트 3 | 체크 아이콘 + 포인트 문구 3개가 차례로 | 1.4초 간격 `Sequence`, 왼쪽에서 `translate` 40→0 |
| 0:08–0:12 | 240–360 | ③ 할인 | `30% OFF` 큰 숫자 카운트업, `29,000원` 취소선 → `20,300원` | 할인 숫자 `interpolate` 0→30, 판매가는 8.5초에 등장 |
| 0:12–0:15 | 360–450 | ④ CTA | 알약 버튼 "지금 주문하기 →", 기간 문구, `광고` 표시(선택) | 버튼 `scale 1 ↔ 1.04` 펄스(`frame % 24`), 화살표 살짝 이동 |

## Remotion 구현 원칙

1. **모든 움직임은 `useCurrentFrame()` + `interpolate()` + `spring()`.** CSS `animation`/`transition` 금지.
2. **`Sequence`로 씬 구간을 나누고** 각 씬 안에서 로컬 프레임을 사용한다. 배경은 `AbsoluteFill` 한 장.
3. **가격 계산은 코드로 검증한다.** `salePrice = Math.round(listPrice * (1 - discount / 100) / 10) * 10` 로 계산해 props의 `salePrice`와 다르면 화면에는 props 값을 쓰고 경고를 남긴다. (예: 29,000원 · 30% → 20,300원)
4. **할인 숫자는 0 → discount로 카운트업**하고 `%`는 고정. 취소선은 `textDecoration: 'line-through'`.
5. **제품 이미지는 `public\`에 두고 `staticFile()`** + `<CanvasImage>`(이전 버전 `<Img>`). 이미지가 없으면 CSS로 제품 박스를 그려도 된다.
6. **CTA는 한 영상에 하나만.** 버튼은 화면 아래 1/3, 최소 높이 96px, 글자 44px 이상.
7. **색 대비**: 배경 위 글자는 4.5:1 이상. 가격·할인은 노랑/주황 계열, 본문은 흰색·짙은 네이비.
8. **과장·허위 표현 금지**: props에 없는 효능·1위·후기 수를 지어내지 않는다. 광고 표기가 필요하면 `showAdBadge: true`로 "광고" 칩을 띄운다.

```tsx
// src/ProductPromo.tsx — 핵심 패턴
import React from 'react';
import {
  AbsoluteFill, Sequence, Easing,
  interpolate, spring, useCurrentFrame, useVideoConfig,
} from 'remotion';

const Discount: React.FC<{discount: number; listPrice: number; salePrice: number}> = ({discount, listPrice, salePrice}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const d = Math.round(interpolate(frame, [0, Math.round(0.9 * fps)], [0, discount], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic),
  }));
  const pop = spring({frame, fps, config: {damping: 10}});
  return (
    <div style={{textAlign: 'center'}}>
      <div style={{fontSize: 270, fontWeight: 900, color: '#FFD43B', lineHeight: 1,
        scale: interpolate(pop, [0, 1], [0.7, 1], {extrapolateRight: 'clamp'})}}>
        {d}<span style={{fontSize: 120}}>%</span> OFF
      </div>
      <div style={{fontSize: 52, fontWeight: 800, color: '#B8C8E6'}}>
        <span style={{textDecoration: 'line-through', marginRight: 20}}>{listPrice.toLocaleString('ko-KR')}원</span>
        <span style={{color: '#FFFFFF'}}>{salePrice.toLocaleString('ko-KR')}원</span>
      </div>
    </div>
  );
};

const CTA: React.FC<{label: string}> = ({label}) => {
  const frame = useCurrentFrame();
  const pulse = 1 + 0.04 * Math.sin((frame % 24) / 24 * Math.PI * 2);
  return (
    <div style={{alignSelf: 'center', background: '#FFD43B', color: '#0E1A2B', fontWeight: 900,
      fontSize: 52, padding: '26px 64px', borderRadius: 999, scale: pulse}}>
      {label} →
    </div>
  );
};

export const ProductPromo: React.FC<ProductPromoProps> = (p) => {
  const {fps} = useVideoConfig();
  const at = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{backgroundColor: '#0E1A2B', fontFamily: 'Noto Sans KR', color: '#fff'}}>
      <Sequence from={0} durationInFrames={at(3)}><Hero product={p} /></Sequence>
      <Sequence from={at(3)} durationInFrames={at(5)}><Points points={p.points} /></Sequence>
      <Sequence from={at(8)} durationInFrames={at(4)}>
        <Discount discount={p.discount} listPrice={p.listPrice} salePrice={p.salePrice} />
      </Sequence>
      <Sequence from={at(12)} durationInFrames={at(3)}><CTA label={p.cta} /></Sequence>
    </AbsoluteFill>
  );
};
```

## 만들기 순서 (Windows PowerShell)
1. `/remotion-product-promo` + 제품명·포인트 3개·정가·할인율·CTA 문구·톤을 한 줄로 입력한다.
2. 에이전트가 `src/ProductPromo.tsx` 생성 → `src/Root.tsx`에 `<Composition id="ProductPromo" width={1920} height={1080} fps={30} durationInFrames={450} />` 등록.
3. `npm run dev` 로 할인 숫자·가격·CTA 마지막 프레임 확인.
4. `npx remotion render ProductPromo out\promo.mp4` 로 뽑는다.
5. 필요하면: "할인 숫자 2배 더 크게", "CTA를 초록색으로", "9:16으로도 뽑아줘" → `width={1080} height={1920}` 컴포지션 추가.

## 품질 체크리스트
- [ ] 할인율과 판매가가 맞는다 (정가 × (1 − 할인율) = 판매가)
- [ ] 원화 표기는 `29,000원` 형식(천 단위 쉼표)
- [ ] 제품명·포인트·CTA 글자가 한 화면에 과하게 많지 않다 (포인트는 최대 3개)
- [ ] CTA 버튼이 화면 밖으로 나가지 않는다
- [ ] 지정한 길이·해상도·fps로 렌더된다
- [ ] props에 없는 효능·수치를 지어내지 않았다

## 복붙 프롬프트 예시 2개

**예시 1 — 15초 16:9 제품 광고**
```
/remotion-product-promo 15초 16:9 제품 광고 만들어줘.
제품 "데일리 수분 크림", 신제품 출시 태그. 핵심 포인트 3개: "24시간 보습", "민감성 테스트 완료", "식물 유래 성분".
정가 29,000원 → 30% 할인 20,300원 (할인 숫자 카운트업, 정가 취소선). CTA "지금 주문하기", 기간 문구 "오늘 24시까지".
톤: 짙은 네이비 배경 + 노란 할인 숫자 + 크림색 제품 박스. 마지막에 "광고" 칩 작게.
```

**예시 2 — 10초 릴스용 9:16 광고**
```
/remotion-product-promo 10초 9:16 세로 광고로 만들어줘. 1080×1920, 30fps.
제품 "에어로 러닝화", 포인트 2개만: "210g 초경량", "출시 기념 20% 할인".
정가 129,000원 → 20% 할인 103,200원. CTA "바로 사기", 버튼 펄스 강하게.
제품 사진은 public\shoe.png 이미지를 <CanvasImage>로 화면 위쪽에 크게.
```
