import {Config} from '@remotion/cli/config';

// 렌더할 때 쓰는 내부 주소를 고정한다(카카오 개발자 사이트에 http://localhost:3099 를 등록해 두면 렌더에서도 지도가 나온다)
Config.setPort(3099);
