import React from 'react';
import {Composition} from 'remotion';
import {ProductPromo, productPromoSchema} from './ProductPromo';

// defaultProps are inline so they stay editable in Remotion Studio.
export const RemotionRoot: React.FC = () => (
	<Composition
		id="ProductPromo"
		component={ProductPromo}
		schema={productPromoSchema}
		width={1920}
		height={1080}
		fps={30}
		durationInFrames={450}
		defaultProps={{
			productName: '데일리 백',
			points: ['저렴한 가격', '다양한 컬러', '튼튼한 내구성', '넉넉한 수납공간'],
			colors: ['#E8DCC4', '#3D6BF5', '#E0423A', '#2F9E5B', '#2A2A2A'],
			listPrice: 29000,
			discount: 30,
			salePrice: 20300,
			cta: '지금 주문하기',
			showAdBadge: true,
		}}
	/>
);
