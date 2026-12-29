import React from 'react';
import {Composition} from 'remotion';
import {MapStory, mapStorySchema} from './MapStory';

// Coordinates are original map pixels (public/map.png is 3840×2160).
// defaultProps are inline so they stay editable in Remotion Studio.
export const RemotionRoot: React.FC = () => (
	<Composition
		id="MapStory"
		component={MapStory}
		schema={mapStorySchema}
		width={1920}
		height={1080}
		fps={30}
		durationInFrames={540}
		defaultProps={{
			mapSrc: 'map.png',
			mapSize: {width: 3840, height: 2160},
			title: '강남역 → 한강공원',
			start: {label: '출발 · 강남역', sub: '', x: 2300, y: 1850},
			waypoint: {label: '중간 · 논현역', sub: '', x: 2050, y: 1300},
			end: {label: '도착 · 잠원한강공원', sub: '', x: 1800, y: 730},
			route: [
				{x: 2300, y: 1850},
				{x: 2300, y: 1500},
				{x: 2050, y: 1500},
				{x: 2050, y: 1100},
				{x: 1800, y: 1100},
				{x: 1800, y: 730},
			],
			zoom: 1.7,
			outro: '총 4.2km · 도보 52분',
			mapCredit: '지도: 예시 이미지 (실제 지형과 다름)',
			mode: 'gis3d',
			geo: {
				start: {lat: 37.497952, lng: 127.027619},
				waypoint: {lat: 37.511093, lng: 127.021415},
				end: {lat: 37.5212, lng: 127.0127},
				route: [
					{lat: 37.497952, lng: 127.027619},
					{lat: 37.504503, lng: 127.025002},
					{lat: 37.511093, lng: 127.021415},
					{lat: 37.516334, lng: 127.020114},
					{lat: 37.5195, lng: 127.0158},
					{lat: 37.5212, lng: 127.0127},
				],
				groundHeight: 45,
			},
			tilt: 45,
		}}
	/>
);
