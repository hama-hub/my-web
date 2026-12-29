import React from 'react';
import {Composition} from 'remotion';
import {ProductPromo, productPromoSchema} from './ProductPromo';

// 2700 frames = 90 s at 30 fps (see SCENES/TOTAL_FRAMES in ProductPromo.tsx).
// defaultProps are inline so they stay editable in Remotion Studio.
export const RemotionRoot: React.FC = () => (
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
			showAdBadge: true,
		}}
	/>
);
