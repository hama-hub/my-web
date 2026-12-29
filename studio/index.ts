import React from 'react';
import {registerRoot} from 'remotion';
import {AllProjects} from './projects.generated';
import {StudioRoot} from './Root';

// 통합 Studio:
// - StudioRoot: 통합 Studio에 바로 만든 영상(studio/Root.tsx)
// - AllProjects: my-web 안의 기존 프로젝트 폴더들(studio/sync.mjs가 자동으로 목록을 만든다)
const Root: React.FC = () => React.createElement(React.Fragment, null, React.createElement(StudioRoot), React.createElement(AllProjects));

registerRoot(Root);
