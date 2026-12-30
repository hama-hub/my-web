import React from 'react';
import {Composition} from 'remotion';
import {ProductPromo, productPromoSchema, CaptionedAudio} from './ProductPromo';

// 2700 frames = 90 s at 30 fps (see SCENES/TOTAL_FRAMES in ProductPromo.tsx).
// defaultProps are inline so they stay editable in Remotion Studio.
export const RemotionRoot: React.FC = () => (
	<>
		<Composition
			id="ProductPromo90"
			component={ProductPromo}
			schema={productPromoSchema}
			width={1920}
			height={1080}
			fps={30}
			durationInFrames={2700}
			defaultProps={{
				productName: '데일리 백',
				points: ['저렴한 가격', '다양한 컬러', '튼튼한 내구성', '넉넉한 수납공간'],
				colors: ['#CDBEEA', '#3D6BF5', '#E0423A', '#2F9E5B', '#2A2A2A'],
				chartTitle: '가장 많이 팔린 가방',
				chartNote: '예시 데이터 · 실제 판매량이 아닙니다',
				chartUnit: '개',
				sales: [
					{name: '데일리 백', value: 1280},
					{name: '캔버스 토트', value: 940},
					{name: '미니 크로스백', value: 760},
					{name: '레더 숄더백', value: 610},
					{name: '백팩 라이트', value: 480},
				],
				reviewTitle: '구매 후기',
				reviewNote: '예시 리뷰 · 실제 구매 후기가 아닙니다',
				reviewCount: 1284,
				rating: 4.8,
				reviews: [
					{name: '김**', stars: 5, text: '가볍고 매일 들기 좋아요', date: '2026-10-03'},
					{name: '이**', stars: 5, text: '색감이 정말 예뻐요', date: '2026-10-11'},
					{name: '박**', stars: 4, text: '수납공간이 넉넉해요', date: '2026-10-19'},
					{name: '최**', stars: 5, text: '가격 대비 만족합니다', date: '2026-10-27'},
					{name: '정**', stars: 5, text: '튼튼하고 마감이 깔끔해요', date: '2026-11-04'},
					{name: '강**', stars: 4, text: '출퇴근용으로 딱이에요', date: '2026-11-12'},
					{name: '조**', stars: 5, text: '컬러별로 사고 싶어요', date: '2026-11-20'},
					{name: '윤**', stars: 5, text: '생각보다 많이 들어가요', date: '2026-11-28'},
					{name: '장**', stars: 4, text: '데일리로 잘 쓰고 있어요', date: '2026-12-06'},
					{name: '임**', stars: 5, text: '선물했는데 반응 좋아요', date: '2026-12-14'},
					{name: '한**', stars: 5, text: '두 번째 구매예요', date: '2026-12-20'},
					{name: '오**', stars: 5, text: '재구매 의사 있어요', date: '2026-12-26'},
				],
				listPrice: 29000,
				discount: 30,
				salePrice: 20300,
				cta: '지금 주문하기',
				follow: {
					name: 'Lunéa 공식',
					handle: 'lunea_official',
					bio: 'Carry your little happiness ♡\n데일리 백 공식 계정 · 신상품과 할인 소식',
					website: 'lunea.example',
					location: '',
				},
				details: ['곰 모양 메탈 장식', '둥근 탑 핸들', '스트랩 연결 고리', '안쪽 수납 포켓', '바닥 보호 징', '뒷면 슬립 포켓'],
				narrationFile: 'promo90-recording-summary.mp3',
				narrationVolume: 1,
				showCaptions: true,
				captions: [
					{text: '루네아 데일리 백', startMs: 600, endMs: 3300},
					{text: '작은 행복을 담는 가방', startMs: 4600, endMs: 7000},
					{text: '첫 번째, 저렴한 가격', startMs: 8000, endMs: 10200},
					{text: '할인가 20,300원', startMs: 10200, endMs: 13000},
					{text: '두 번째, 다양한 컬러', startMs: 14000, endMs: 16300},
					{text: '원하는 색을 골라 보세요', startMs: 16300, endMs: 19200},
					{text: '세 번째, 튼튼한 내구성', startMs: 20200, endMs: 23600},
					{text: '매일 들어도 든든하게', startMs: 23600, endMs: 25600},
					{text: '네 번째, 넉넉한 수납공간', startMs: 26400, endMs: 29400},
					{text: '필요한 소지품을 한 번에', startMs: 29400, endMs: 32200},
					{text: '가까이에서 본 데일리 백', startMs: 32600, endMs: 34600},
					{text: '곰 장식부터 바닥 징까지, 디테일을 살펴보세요', startMs: 34700, endMs: 41400},
					{text: '가장 많이 팔린 가방은', startMs: 42200, endMs: 45400},
					{text: '바로 데일리 백', startMs: 45400, endMs: 51000},
					{text: '구매 후기 평점 4.8점', startMs: 52000, endMs: 56000},
					{text: '후기 1,284개가 쌓였어요', startMs: 56000, endMs: 59500},
					{text: '릴스로 만나는 데일리 백', startMs: 60300, endMs: 65500},
					{text: '지금 30% 할인', startMs: 66300, endMs: 69000},
					{text: '29,000원에서 20,300원으로', startMs: 69000, endMs: 74000},
					{text: '공식 계정을 팔로우하고 소식을 받아 보세요', startMs: 74800, endMs: 80300},
					{text: '루네아 데일리 백, 20,300원', startMs: 81200, endMs: 84800},
					{text: '작은 행복을 담는 가방, 루네아', startMs: 84800, endMs: 89600},
				],
				showAdBadge: true,
			}}
		/>
		<Composition
			id="CaptionedAudio4"
			component={CaptionedAudio}
			durationInFrames={2701}
			fps={30}
			width={1920}
			height={1080}
		/>
	</>
);
