import React from 'react';
import {Composition} from 'remotion';
import {DataChart, dataChartSchema} from './DataChart';

// defaultProps are inline so they stay editable in Remotion Studio.
export const RemotionRoot: React.FC = () => (
	<Composition
		id="DataChart"
		component={DataChart}
		schema={dataChartSchema}
		width={1920}
		height={1080}
		fps={30}
		durationInFrames={480}
		defaultProps={{
			title: '주요 상반기 구독자 수',
			subtitle: '단위: 명 · 1~5월',
			unit: '명',
			source: '자체 집계',
			bars: [{
				label: '1월',
				value: 300,
			}, {
				label: '2월',
				value: 48,
			}, {
				label: '3월',
				value: 310,
			}, {
				label: '4월',
				value: 76,
			}, {
				label: '5월',
				value: 92,
			}],
			highlightLabel: '5월',
			callout: '5월 92명',
			takeaway: '1~5월 중 가장 많은 달',
		}}
	/>
);
