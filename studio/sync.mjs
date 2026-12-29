// my-web 안의 Remotion 프로젝트를 찾아 통합 Studio 목록을 만든다.
// 새 프로젝트 폴더를 만들면 다음에 `npm run studio`를 실행할 때 자동으로 목록에 들어온다.
import fs from 'node:fs';
import path from 'node:path';
import {execSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['studio', 'node_modules', 'public', 'out']);
// 프로젝트 package.json에 있어도 화면 코드에서 쓰지 않는 무거운 패키지는 통합 Studio에 설치하지 않는다
const SKIP_DEPS = new Set(['@huggingface/transformers', '@remotion/whisper-webgpu']);

const warn = (m) => console.log(`  ⚠ ${m}`);
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const toPosix = (p) => p.split(path.sep).join('/');

// 1) 프로젝트 찾기
const projects = [];
for (const name of fs.readdirSync(ROOT).sort()) {
	const dir = path.join(ROOT, name);
	if (name.startsWith('.') || SKIP_DIRS.has(name) || !fs.statSync(dir).isDirectory()) continue;
	const pkgPath = path.join(dir, 'package.json');
	if (!fs.existsSync(pkgPath)) continue;
	const pkg = readJson(pkgPath);
	const deps = {...pkg.dependencies, ...pkg.devDependencies};
	if (!deps.remotion) continue;

	// 진입 파일: package.json 스크립트의 `remotion studio <파일>`, 없으면 index.*
	const script = Object.values(pkg.scripts ?? {}).find((s) => /remotion\s+(studio|preview|render)\s+\S+/.test(s));
	let entry = script?.match(/remotion\s+(?:studio|preview|render)\s+(\S+\.(?:tsx?|jsx?))/)?.[1];
	if (!entry) entry = ['index.ts', 'index.tsx', 'index.jsx', 'index.js', 'src/index.ts'].find((f) => fs.existsSync(path.join(dir, f)));
	if (!entry || !fs.existsSync(path.join(dir, entry))) {
		warn(`${name}: 진입 파일을 찾지 못해 건너뜀`);
		continue;
	}
	const src = fs.readFileSync(path.join(dir, entry), 'utf8');
	const rootName = src.match(/registerRoot\(\s*(\w+)\s*\)/)?.[1];
	const imp = rootName && [...src.matchAll(/import\s+(\{[^}]*\}|\w+)\s+from\s+['"]([^'"]+)['"]/g)].find((m) => m[1].replace(/[{}]/g, '').split(',').some((x) => x.trim().split(/\s+as\s+/).pop() === rootName));
	if (!imp) {
		warn(`${name}: registerRoot(...)의 Root 컴포넌트를 찾지 못해 건너뜀`);
		continue;
	}
	const named = imp[1].startsWith('{');
	const rootFile = path.resolve(path.dirname(path.join(dir, entry)), imp[2]);
	const rootPath = ['', '.tsx', '.ts', '.jsx', '.js'].map((e) => rootFile + e).find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
	const ids = rootPath ? [...fs.readFileSync(rootPath, 'utf8').matchAll(/<(?:Composition|Still)\b[\s\S]{0,800}?\bid=["']([^"']+)["']/g)].map((m) => m[1]) : [];
	projects.push({name, dir, pkg, deps, rootName, named, importPath: imp[2], entry, ids});
}

// 2) 컴포지션 이름 겹침 확인(겹치면 Studio가 열리지 않으므로 뒤 프로젝트를 뺀다)
const seen = new Map();
const hubRoot = path.join(ROOT, 'studio', 'Root.tsx');
if (fs.existsSync(hubRoot)) {
	for (const m of fs.readFileSync(hubRoot, 'utf8').matchAll(/<(?:Composition|Still)\b[\s\S]{0,800}?\bid=["']([^"']+)["']/g)) seen.set(m[1], '통합 Studio(studio/Root.tsx)');
}
const included = projects.filter((p) => {
	const dup = p.ids.find((id) => seen.has(id));
	if (dup) {
		warn(`${p.name}: 컴포지션 이름 "${dup}"이(가) ${seen.get(dup)}와 겹쳐 목록에서 뺌 → 한쪽 id를 바꿔 주세요`);
		return false;
	}
	p.ids.forEach((id) => seen.set(id, p.name));
	return true;
});

// 3) 목록 파일 만들기
const lines = ['// 자동 생성 파일: studio/sync.mjs가 만든다. 직접 고치지 마세요.', "import React from 'react';", "import {Folder} from 'remotion';"];
included.forEach((p, i) => {
	const rel = toPosix(path.relative(path.join(ROOT, 'studio'), path.resolve(path.dirname(path.join(p.dir, p.entry)), p.importPath)));
	lines.push(p.named ? `import {${p.rootName} as P${i}} from '${rel}';` : `import P${i} from '${rel}';`);
});
lines.push('', 'export const AllProjects: React.FC = () => (', '\t<>');
included.forEach((p, i) => lines.push(`\t\t<Folder name="${p.name.replace(/[^a-zA-Z0-9-]/g, '-')}">`, `\t\t\t<P${i} />`, '\t\t</Folder>'));
lines.push('\t</>', ');', '');
fs.writeFileSync(path.join(ROOT, 'studio', 'projects.generated.tsx'), lines.join('\n'));

// 4) public 파일 모으기(staticFile()이 통합 Studio에서도 찾도록)
const pubRoot = path.join(ROOT, 'public');
const manifestPath = path.join(pubRoot, '.sources.json');
fs.mkdirSync(pubRoot, {recursive: true});
const owners = fs.existsSync(manifestPath) ? readJson(manifestPath) : {};
const copyTree = (from, project, rel = '') => {
	for (const f of fs.readdirSync(path.join(from, rel))) {
		const r = path.join(rel, f);
		const s = path.join(from, r);
		if (fs.statSync(s).isDirectory()) {
			copyTree(from, project, r);
			continue;
		}
		const key = toPosix(r);
		const d = path.join(pubRoot, r);
		if (owners[key] && owners[key] !== project && fs.existsSync(d) && !fs.readFileSync(d).equals(fs.readFileSync(s))) {
			warn(`public/${key}: ${owners[key]}와 ${project}에 같은 이름의 다른 파일이 있어 ${owners[key]} 것을 씀`);
			continue;
		}
		const st = fs.statSync(s);
		if (!fs.existsSync(d) || fs.statSync(d).size !== st.size || fs.statSync(d).mtimeMs < st.mtimeMs) {
			fs.mkdirSync(path.dirname(d), {recursive: true});
			fs.copyFileSync(s, d);
		}
		owners[key] = project;
	}
};
for (const p of included) if (fs.existsSync(path.join(p.dir, 'public'))) copyTree(path.join(p.dir, 'public'), p.name);
fs.writeFileSync(manifestPath, JSON.stringify(owners, null, 2));

// 5) .env 모으기(REMOTION_로 시작하는 값만, 이미 있는 값은 덮어쓰지 않음)
const envPath = path.join(ROOT, '.env');
const env = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const have = new Set(env.split(/\r?\n/).map((l) => l.split('=')[0].trim()).filter(Boolean));
const add = [];
for (const p of included) {
	const pe = path.join(p.dir, '.env');
	if (!fs.existsSync(pe)) continue;
	for (const l of fs.readFileSync(pe, 'utf8').split(/\r?\n/)) {
		const k = l.split('=')[0].trim();
		if (k.startsWith('REMOTION_') && !have.has(k)) {
			add.push(l);
			have.add(k);
		}
	}
}
if (add.length) fs.writeFileSync(envPath, env + (env && !env.endsWith('\n') ? '\n' : '') + add.join('\n') + '\n');

// 6) 필요한 패키지 설치(프로젝트들이 쓰는 패키지를 통합 Studio에도 같은 버전으로)
const hubPkgPath = path.join(ROOT, 'package.json');
const hubPkg = readJson(hubPkgPath);
const installed = {...hubPkg.dependencies};
const need = {};
for (const p of included) {
	for (const [k, v] of Object.entries(p.pkg.dependencies ?? {})) {
		if (SKIP_DEPS.has(k)) continue;
		if (installed[k] || need[k]) {
			if ((installed[k] ?? need[k]) !== v) warn(`${k}: ${p.name}는 ${v}, 통합 Studio는 ${installed[k] ?? need[k]} 사용`);
			continue;
		}
		need[k] = v;
	}
}
if (Object.keys(need).length) {
	console.log(`  패키지 설치: ${Object.keys(need).join(', ')}`);
	execSync(`npm install --save-exact --no-audit --no-fund ${Object.entries(need).map(([k, v]) => `"${k}@${v}"`).join(' ')}`, {cwd: ROOT, stdio: 'inherit'});
}

console.log(`통합 Studio 목록: ${included.map((p) => `${p.name}(${p.ids.join(', ')})`).join(' · ')}`);
