import type {CalculateMetadataFunction} from 'remotion';
import type {WeatherData, WeatherVideoProps} from './WeatherVideo';

// 위치 확인이 안 될 때 쓰는 기본 위치: 서울시청
const SEOUL_CITY_HALL = {lat: 37.5663, lon: 126.9779, name: '서울시청'};

type Coords = {lat: number; lon: number};

// 브라우저 위치(Studio 미리보기에서 위치 권한을 허용했을 때만 동작)
const getBrowserPosition = (): Promise<Coords | null> =>
	new Promise((resolve) => {
		if (typeof navigator === 'undefined' || !navigator.geolocation) {
			resolve(null);
			return;
		}
		const timer = setTimeout(() => resolve(null), 8000);
		navigator.geolocation.getCurrentPosition(
			(p) => {
				clearTimeout(timer);
				resolve({lat: p.coords.latitude, lon: p.coords.longitude});
			},
			() => {
				clearTimeout(timer);
				resolve(null);
			},
			{timeout: 7000, maximumAge: 10 * 60 * 1000},
		);
	});

// .env에 REMOTION_WEATHER_LAT / REMOTION_WEATHER_LON을 넣으면 그 좌표를 쓴다(렌더에서도 같은 위치)
const getEnvPosition = (): Coords | null => {
	const lat = Number(process.env.REMOTION_WEATHER_LAT);
	const lon = Number(process.env.REMOTION_WEATHER_LON);
	if (!process.env.REMOTION_WEATHER_LAT || !process.env.REMOTION_WEATHER_LON) return null;
	if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
	return {lat, lon};
};

const pad = (n: number) => String(n).padStart(2, '0');

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
// 비·눈 같은 날씨가 하루 중 한 번이라도 있으면 그 날의 대표 날씨로 삼는다
const SEVERITY: Record<string, number> = {Thunderstorm: 5, Snow: 4, Rain: 3, Drizzle: 2};

type ForecastItem = {
	dt: number;
	main: {temp_min: number; temp_max: number};
	weather: {main: string; description: string}[];
	pop?: number;
};

// 3시간 단위 예보(최대 40개)를 현지 날짜별로 묶는다
const groupDays = (list: ForecastItem[], tz: number) => {
	const byDay = new Map<string, ForecastItem[]>();
	for (const it of list) {
		const d = new Date((it.dt + tz) * 1000);
		const key = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
		byDay.set(key, [...(byDay.get(key) ?? []), it]);
	}
	return [...byDay.entries()].map(([key, items], i) => {
		const [y, m, dd] = key.split('-').map(Number);
		const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()];
		const severe = items
			.filter((it) => SEVERITY[it.weather[0]?.main] && (it.pop ?? 0) >= 0.3)
			.sort((a, b) => SEVERITY[b.weather[0].main] - SEVERITY[a.weather[0].main])[0];
		const counts = new Map<string, number>();
		for (const it of items) {
			const k = it.weather[0]?.main ?? 'Clouds';
			counts.set(k, (counts.get(k) ?? 0) + 1);
		}
		const common = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
		const pick = severe ?? items.find((it) => it.weather[0]?.main === common) ?? items[0];
		return {
			label: i === 0 ? '오늘' : i === 1 ? '내일' : weekday,
			date: `${pad(m)}.${pad(dd)}`,
			weekday,
			main: pick.weather[0]?.main ?? 'Clouds',
			description: pick.weather[0]?.description ?? '',
			min: Math.round(Math.min(...items.map((it) => it.main.temp_min))),
			max: Math.round(Math.max(...items.map((it) => it.main.temp_max))),
			pop: Math.round(Math.max(...items.map((it) => it.pop ?? 0)) * 100),
			partial: items.length < 8,
		};
	});
};

const fetchJson = async (url: string, signal?: AbortSignal) => {
	const res = await fetch(url, {signal});
	if (!res.ok) {
		throw new Error(res.status === 401 ? 'API 키를 확인해 주세요 (401)' : `날씨 서버 오류 (${res.status})`);
	}
	return res.json();
};

export const loadWeather = async (useMyLocation: boolean, signal?: AbortSignal): Promise<WeatherData> => {
	const key = process.env.REMOTION_OPENWEATHER_API_KEY;
	if (!key) {
		return {ok: false, error: '.env에 REMOTION_OPENWEATHER_API_KEY가 없어요'};
	}

	let coords: Coords | null = null;
	let source: 'env' | 'gps' | 'fallback' = 'fallback';
	if (useMyLocation) {
		coords = getEnvPosition();
		if (coords) source = 'env';
		else {
			coords = await getBrowserPosition();
			if (coords) source = 'gps';
		}
	}
	if (!coords) {
		coords = {lat: SEOUL_CITY_HALL.lat, lon: SEOUL_CITY_HALL.lon};
		source = 'fallback';
	}

	try {
		const base = 'https://api.openweathermap.org';
		const q = `lat=${coords.lat}&lon=${coords.lon}&units=metric&lang=kr&appid=${key}`;
		const [w, fc] = await Promise.all([
			fetchJson(`${base}/data/2.5/weather?${q}`, signal),
			// 무료 키로 받을 수 있는 범위: 오늘부터 5일 뒤까지 3시간 단위 예보
			fetchJson(`${base}/data/2.5/forecast?${q}`, signal),
		]);
		const days = groupDays(fc.list ?? [], fc.city?.timezone ?? w.timezone);

		let place: string = SEOUL_CITY_HALL.name;
		if (source !== 'fallback') {
			place = w.name || '내 위치';
			try {
				const geo = await fetchJson(
					`${base}/geo/1.0/reverse?lat=${coords.lat}&lon=${coords.lon}&limit=1&appid=${key}`,
					signal,
				);
				place = geo?.[0]?.local_names?.ko || geo?.[0]?.name || place;
			} catch {
				// 지역 이름을 못 받아도 날씨는 그대로 보여 준다
			}
		}

		const local = new Date((w.dt + w.timezone) * 1000);
		return {
			ok: true,
			place,
			source,
			main: w.weather?.[0]?.main ?? 'Clouds',
			description: w.weather?.[0]?.description ?? '',
			night: String(w.weather?.[0]?.icon ?? 'd').endsWith('n'),
			temp: Math.round(w.main.temp),
			feelsLike: Math.round(w.main.feels_like),
			tempMin: Math.round(w.main.temp_min),
			tempMax: Math.round(w.main.temp_max),
			humidity: Math.round(w.main.humidity),
			wind: Math.round(w.wind.speed * 10) / 10,
			days,
			time: `${pad(local.getUTCMonth() + 1)}.${pad(local.getUTCDate())} ${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`,
		};
	} catch (e) {
		if (signal?.aborted) throw e;
		return {ok: false, error: e instanceof Error ? e.message : '날씨 정보를 불러오지 못했어요'};
	}
};

export const calculateWeather: CalculateMetadataFunction<WeatherVideoProps> = async ({props, abortSignal}) => {
	const weather = await loadWeather(props.useMyLocation, abortSignal);
	return {props: {...props, weather}};
};
