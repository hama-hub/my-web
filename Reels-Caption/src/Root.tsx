import React from 'react';
import {Composition} from 'remotion';
import {ReelsCaption, reelsCaptionSchema} from './ReelsCaption';

// defaultProps are inline so they stay editable in Remotion Studio.
export const RemotionRoot: React.FC = () => (
	<Composition
		id="ReelsCaption"
		component={ReelsCaption}
		schema={reelsCaptionSchema}
		width={1080}
		height={1920}
		fps={30}
		durationInFrames={450}
		defaultProps={{
			hookLines: ['왜 이 영상,', '3초면 끝?'],
			hookHighlight: '3초',
			words: [
				{text: '오늘의', start: 3.3, end: 5.6},
				{text: '핵심은', start: 5.6, end: 7.9},
				{text: '자막입니다', start: 7.9, end: 11},
			],
			payoff: '오늘의 핵심은 자막입니다',
			payoffHighlight: '자막',
			cta: '저장 · 팔로우',
			hookEnd: 3,
			payoffStart: 11,
			ctaStart: 13,
		}}
	/>
);
