import path from 'node:path';
import {Config} from '@remotion/cli/config';

// Resolve the "@/..." imports used by the remocn registry components.
Config.overrideWebpackConfig((config) => ({
	...config,
	resolve: {
		...config.resolve,
		alias: {...(config.resolve?.alias ?? {}), '@': path.join(process.cwd(), 'src')},
	},
}));
