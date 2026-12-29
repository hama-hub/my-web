import React from 'react';
import {Composition} from 'remotion';
import {WeatherVideo, weatherVideoSchema} from './WeatherVideo';
import {calculateWeather} from './weather';

export const RemotionRoot: React.FC = () => {
	return (
		<Composition
			id="WeatherVideo"
			component={WeatherVideo}
			width={1080}
			height={1920}
			fps={30}
			durationInFrames={450}
			schema={weatherVideoSchema}
			calculateMetadata={calculateWeather}
			defaultProps={{
				useMyLocation: true,
				cta: '저장 · 팔로우',
				weather: null,
			}}
		/>
	);
};
