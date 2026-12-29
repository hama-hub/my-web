import path from 'node:path';
import {Config} from '@remotion/cli/config';

// "@/..." 경로를 src 폴더로 연결(remocn 컴포넌트용)
Config.overrideWebpackConfig((config) => ({
	...config,
	resolve: {
		...config.resolve,
		alias: {...(config.resolve?.alias ?? {}), '@': path.join(process.cwd(), 'src')},
	},
}));
