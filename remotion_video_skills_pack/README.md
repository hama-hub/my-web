# Remotion 영상 스킬팩 6종 (Windows · 학생 배포용)

Claude Code가 바로 읽고 영상 코드를 만들어 주는 **Remotion 스킬 6종**입니다.
뉴스 브리핑 · 데이터 차트 · 릴스 자막 · 카드뉴스 모션 · 제품 광고 · 지도 스토리 — 만들고 싶은 포맷 하나를 골라 부르면 됩니다.

---

## 1. 설치 — PowerShell에 3줄 복붙

압축을 푼 폴더에서 PowerShell을 열고 순서대로 실행하세요.

```powershell
# ① 압축 풀기 (아직 안 풀었다면)
Expand-Archive -Path .\remotion_video_skills_pack_20261223.zip -DestinationPath . -Force

# ② 프로젝트의 .claude\skills 폴더로 6개 스킬 복사 (폴더가 없으면 자동 생성)
New-Item -ItemType Directory -Force .\.claude\skills | Out-Null; Get-ChildItem .\remotion-video-skills -Directory | Copy-Item -Destination .\.claude\skills -Recurse -Force

# ③ 프로젝트 폴더에서 Claude Code를 열고 스킬 이름을 입력 (예: /remotion-news-brief)
```

- **모든 프로젝트에서 쓰려면** (사용자 폴더에 복사):
  ```powershell
  New-Item -ItemType Directory -Force $HOME\.claude\skills | Out-Null; Get-ChildItem .\remotion-video-skills -Directory | Copy-Item -Destination $HOME\.claude\skills -Recurse -Force
  ```
- **공식 Remotion 스킬과 함께 쓰기 (권장)**:
  ```powershell
  npx skills add remotion-dev/skills
  ```
  공식 14종이 `.agents\skills`에 설치되고 `.claude\skills`에 자동 연결됩니다. 그다음 위 ②를 실행하면 이 팩 6종이 같은 폴더에 추가됩니다.
- **확인**: Claude Code에서 `/` 를 입력했을 때 `remotion-news-brief` 등 6개가 목록에 보이면 OK.
  목록에 안 보이면 Claude Code를 껐다가 다시 열어 주세요(스킬은 시작할 때 읽습니다).

---

## 2. 6종 요약

| # | 스킬 이름 | 만드는 영상 | 화면비 · 해상도 | 기본 길이 | 컴포지션 ID |
|---|---|---|---|---|---|
| 1 | `remotion-news-brief` | 뉴스 브리핑 · 속보 | 16:9 · 1920×1080 | 24초 | `NewsBrief` |
| 2 | `remotion-data-chart` | 데이터 · 통계 차트 (막대·선·순위 변동) | 16:9 · 1920×1080 | 16초 | `DataChart` |
| 3 | `remotion-reels-caption` | 릴스 · 쇼츠 세로 자막 (첫 3초 후킹) | 9:16 · 1080×1920 | 15초 | `ReelsCaption` |
| 4 | `remotion-cardnews-motion` | 카드뉴스 → 모션 (슬라이드 5~8장) | 1:1 · 1080×1080 | 15초 | `CardNews` |
| 5 | `remotion-product-promo` | 제품 · 홍보 10~15초 광고 | 16:9 · 1920×1080 | 15초 | `ProductPromo` |
| 6 | `remotion-map-story` | 지도 · 동선 스토리 (줌인·핀·말풍선) | 16:9 · 1920×1080 | 18초 | `MapStory` |

모든 스킬 기본값은 **30fps · H.264 MP4(`npx remotion render`)** 이며, 화면비·길이는 프롬프트로 바꿀 수 있습니다.

---

## 3. 폴더 구조

```
remotion-video-skills/
├─ README.md                              ← 이 파일
├─ remotion-news-brief/
│  ├─ SKILL.md                            ← Claude Code가 읽는 스킬 정의
│  ├─ prompts.md                          ← 복붙 프롬프트 모음
│  └─ sample-data.json                    ← 예시 입력(props) 샘플
├─ remotion-data-chart/       (SKILL.md · prompts.md · sample-data.json)
├─ remotion-reels-caption/    (SKILL.md · prompts.md · sample-data.json)
├─ remotion-cardnews-motion/  (SKILL.md · prompts.md · sample-data.json)
├─ remotion-product-promo/    (SKILL.md · prompts.md · sample-data.json)
└─ remotion-map-story/        (SKILL.md · prompts.md · sample-data.json)
```

스킬 폴더는 `remotion-<포맷>` 하나가 곧 `.claude\skills\remotion-<포맷>\SKILL.md` 한 벌입니다.
`sample-data.json`의 값은 `defaultProps`에 그대로 넣거나, 렌더할 때 `--props=.\sample-data.json`으로 넘길 수 있습니다.

---

## 4. 준비물

| 항목 | 확인 |
|---|---|
| **Node.js** 20.19+ / 22.13+ / 24+ | PowerShell에서 `node -v` |
| **Remotion 프로젝트** | 없으면 `npx create-video@latest --yes --blank --skills my-video` → `cd my-video` |
| **Claude Code** | 프로젝트 폴더에서 실행 |
| **인터넷** | 첫 렌더 때 Chrome Headless Shell을 자동으로 받습니다 |

---

## 5. 한 편 뽑는 흐름 (PowerShell)

```powershell
# 1) 미리보기 — 브라우저 Studio가 열립니다
npm run dev

# 2) 다른 PowerShell 창에서 렌더 — 컴포지션 ID를 쓰고 out\ 폴더에 저장
npx remotion render NewsBrief out\news.mp4

# 3) 스틸 1컷(썸네일) — 원하는 프레임 하나만 뽑기
npx remotion still NewsBrief out\poster.png --frame=30
```

컴포지션 ID가 기억 안 나면 `npx remotion compositions` 로 목록을 확인하세요.
값만 바꿔 다시 뽑을 때는 `npx remotion render DataChart out\chart.mp4 --props=.\remotion-video-skills\remotion-data-chart\sample-data.json` 처럼 props 파일을 넘깁니다.

---

## 6. 주의사항

- **Remotion 라이선스**: 개인과 **3인 이하 기업은 무료**(상업 이용 포함), 그보다 큰 회사는 회사 라이선스가 필요합니다. → remotion.dev/license
- **개인정보·키 금지**: 이 팩은 학생 배포용으로, 개인 이름·계정·API 키가 들어 있지 않습니다. 만든 영상에 남의 개인정보를 넣지 마세요.
- **출처 표시**: 뉴스·통계·지도 영상에는 출처를 화면에 적어 주세요. 지도 이미지를 쓸 때는 제공처 표기(예: `© OpenStreetMap contributors`)와 이용 약관을 지킵니다.
- **수치 확인**: 차트·할인 계산은 프롬프트에 적은 숫자를 기준으로 합니다. 렌더 전에 원본 숫자와 할인율을 한 번 더 확인하세요.
- **명령어는 Windows PowerShell 기준**입니다. 폴더 구분자는 `\` 입니다.

---

## 7. 공식 출처

- Remotion 문서 — https://www.remotion.dev/docs
- 공식 스킬 저장소 — https://github.com/remotion-dev/skills
- 라이선스 — https://www.remotion.dev/license

기준 버전: Remotion 4.x (공식 스킬 4.0.548 문서 기준, 2026-12 확인)
