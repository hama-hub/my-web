import React from 'react';
import {Composition} from 'remotion';
import {NewsBrief, newsBriefSchema} from './NewsBrief';

// defaultProps are written inline so they stay editable in Remotion Studio.
export const RemotionRoot: React.FC = () => (
	<Composition
		id="NewsBrief"
		component={NewsBrief}
		schema={newsBriefSchema}
		width={1920}
		height={1080}
		fps={30}
		durationInFrames={720}
		defaultProps={{
			kicker: 'BREAKING',
			programLabel: '뉴스 브리핑',
			dateLabel: '2026.12.28',
			title: 'AI 반도체 수출 동향',
			headline: 'AI 반도체 수출 역대 최대',
			highlight: '역대 최대',
			subheadlines: ['12월 1~20일 87억 달러', '전년 대비 +21%'],
			stats: [
				{prefix: '', value: 87, unit: '억 달러', label: '12월 1~20일 수출액'},
				{prefix: '+', value: 21, unit: '%', label: '전년 대비 증가율'},
				{prefix: '', value: 20, unit: '일', label: '집계 기간 (12.1~12.20)'},
			],
			points: [
				'12월 1~20일 AI 반도체 수출 87억 달러',
				'전년 같은 기간보다 21% 증가',
				'AI 반도체 수출 역대 최대 기록',
			],
			sources: ['산업통상자원부', '관세청'],
		}}
	/>
);
