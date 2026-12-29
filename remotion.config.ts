import path from 'node:path';
import {Config} from '@remotion/cli/config';

// 통합 Studio 설정
// 1) 모든 프로젝트가 react·remotion을 통합 Studio의 node_modules 하나에서 불러오게 한다(중복 로딩 방지)
// 2) "@/..." 경로는 그 파일이 속한 프로젝트의 src 폴더로 연결한다(Product-Promo-90의 remocn 컴포넌트용)
const ROOT = process.cwd();
const atAlias = {
	apply(resolver: any) {
		const target = resolver.ensureHook('resolve');
		resolver.getHook('described-resolve').tapAsync('ProjectAtAlias', (request: any, ctx: any, cb: any) => {
			const req: string | undefined = request.request;
			if (!req || !req.startsWith('@/')) return cb();
			const rel = path.relative(ROOT, request.path ?? '');
			const project = rel.split(path.sep)[0];
			if (!project || project.startsWith('..')) return cb();
			const next = {...request, request: path.join(ROOT, project, 'src', req.slice(2))};
			resolver.doResolve(target, next, `@/ → ${project}/src`, ctx, cb);
		});
	},
};

// 렌더 내부 주소 고정(카카오맵 도메인 등록용: http://localhost:3099)
Config.setPort(3099);

Config.overrideWebpackConfig((config) => ({
	...config,
	resolve: {
		...config.resolve,
		modules: [path.join(ROOT, 'node_modules'), 'node_modules'],
		plugins: [...(config.resolve?.plugins ?? []), atAlias],
	},
}));
