# 살림픽 — 고급 상품 모아보기 (GitHub Pages)

쿠팡 파트너스 YouTube Shorts 채널 **살림픽**(`@salimpick1`, `UCrLl-65uF-qXTdn9ItbCklA`)의 상품 링크 허브입니다.
모바일 우선(최대 폭 560px 에디토리얼 시트)으로 설계된 순수 정적 사이트라 GitHub Pages에 그대로 올리면 됩니다.

- 배포 예정 주소: `https://marux3000-ops.github.io/salimpick-links/` *(저장소 이름이 다르면 `index.html`의 canonical·og:url·og:image 절대 URL도 함께 바꿔 주세요.)*
- 브랜드 톤: Warm obsidian `#121114` · Champagne gold `#E2B97B` · Ivory `#FAF7F2`

## 폴더 구조

```
salimpick-links/
├── index.html              # 시맨틱 HTML, OG/Twitter 메타, 상단·하단 FTC 고지
├── styles.css              # 럭셔리 에디토리얼 스타일 (모바일 우선, 560px 시트)
├── app.js                  # products.json 렌더링 · 카테고리 필터 · 검색
├── data/
│   ├── products.json       # ★ 단일 원본 (single source of truth)
│   └── products-data.js    # sync-data.py가 자동 생성하는 file:// 용 폴백
├── assets/
│   ├── profile.png         # 살림픽 엠블럼 (480×480)
│   ├── favicon.png / apple-touch-icon.png
│   ├── han4l.jpg           # #02 한경희 4L 가습기 공식 상품 이미지
│   ├── collection-01.jpg   # #01 가이드용 중립 커버 (제품 사진 아님)
│   └── og-cover.jpg        # 1200×630 OG 이미지
├── tools/sync-data.py      # products.json → products-data.js 동기화 + 검증
├── site.webmanifest
├── .nojekyll               # GitHub Pages가 Jekyll 처리 없이 그대로 서빙
└── preview_mobile.png / preview_desktop.png
```

## 매일 자동 업데이트 방법 (15:00 예약 작업용)

> 핵심 원칙: **가격·평점·가짜 후기는 절대 넣지 않습니다.** 확인된 공개 스펙과 쿠팡 파트너스 공식 단축 링크만 사용합니다.

1. **이미지 복사** — 쿠팡 파트너스 Open API가 준 공식 `productImage`를 내려받아 `assets/`에 넣습니다. 예: `assets/<slug>.jpg` (600px 안팎으로 리사이즈하면 가볍고 좋습니다). 가이드·컬렉션 회차는 제품 사진 대신 중립 커버를 사용합니다.
2. **`data/products.json`에 항목 1개 추가** — 최신 회차가 위로 오도록 정렬되므로 배열 끝에 추가해도 됩니다. 필드:

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `id` | ✓ | 고유 영문 slug (예: `han4l-hd700m`) |
| `episode` | ✓ | 회차 (예: `"#03"`) |
| `date` | ✓ | 게시(예약) 날짜 `YYYY-MM-DD` |
| `category` | ✓ | 카테고리 칩 자동 생성 (예: `"계절·가습"`, `"주방"`, `"정리·수납"`) |
| `title` | ✓ | 상품·가이드 제목 (과장·가격 표기 금지) |
| `subtitle` | – | 확인된 핵심 스펙 한 줄 |
| `highlights` | – | 짧은 태그 2~3개 (예: `["4.0L", "최저 25dB", "무드등"]`) |
| `specNote` | – | 수치의 기준을 밝히는 작은 각주 (예: "스펙 표기 기준") |
| `image` | ✓ | `assets/...` 상대 경로 (이미지가 정말 없을 때만 `null`) |
| `imageAlt` | – | 이미지 대체 텍스트 |
| `coupangUrl` | ✓* | 쿠팡 파트너스 단축 링크 `https://link.coupang.com/a/...` (*1개 상품 카드. 다중 상품은 `links` 사용) |
| `coupangLabel` | – | CTA 문구 (기본 `쿠팡에서 자세히 보기`) |
| `coupangNote` | – | 링크 성격 안내 (예: 검색 결과로 연결). 생 URL은 넣지 말고 짧은 안내 문구만 |
| `links` | – | 다중 상품용 배열 `[{ "num": "01", "label": "위닉스 공기청정기", "url": "https://link.coupang.com/a/..." }]`. 있으면 단일 CTA 대신 제품별 링크 버튼이 표시됨 (`coupangUrl` 대체) |
| `youtubeUrl` | – | 쇼츠 URL `https://youtube.com/shorts/<id>` |
| `youtubePublishAt` | – | 예약 공개 시각 ISO 8601 (예: `2026-12-25T18:00:00+09:00`). 그 시각 전에는 링크 옆에 "공개 예정" 안내가 자동 표시됩니다. |
| `featured` | ✓ | `true`면 맨 위 **오늘의 픽** 스포트라이트 카드로 표시. 가장 최신 1개에만 `true`를 두는 것을 권장합니다. |
| `isCollection` | – | `true`면 썸네일에 `모아보기` 배지 표시 (검색·가이드형 회차) |

3. **폴백 동기화 실행** — 아래를 실행하면 검증 후 `data/products-data.js`가 갱신됩니다.
   ```bash
   python3 /workspace/salimpick-links/tools/sync-data.py
   ```
   (`file://`로 `index.html`을 직접 열었을 때만 쓰이는 폴백입니다. HTTP 배포에서는 `products.json`을 먼저 fetch 합니다.)
4. **커밋·푸시** — GitHub Pages에 push하면 1~3분 안에 반영됩니다.
5. **간단 검증**(선택) — 로컬 서버로 열어 콘솔 오류 0·깨진 이미지 0·가로 스크롤 0을 확인합니다.

### 기존 #02 featured 해제 예시

새 회차에 `"featured": true`를 주면, 정렬상 가장 최신 회차가 스포트라이트로 선택됩니다. 이전 회차의 `featured`는 `false`로 바꿔 주세요.

## FTC 고지 (빼지 말 것)

상단 스트립과 하단 푸터에 아래 문구가 들어가 있습니다.

> 이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.

푸터의 `가격·재고는 쿠팡 페이지에서 실시간 확인해 주세요.` 문구도 유지해 주세요.

## 접근성·품질 메모

- 모든 외부 링크는 `target="_blank" rel="noopener noreferrer sponsored"`로 새 창에서 열립니다.
- 이미지·필터·검색·빈 상태가 키보드와 스크린리더를 지원합니다 (`aria-pressed`, 라이브 결과 수, 스킵 링크).
- `prefers-reduced-motion`에서 모션을 끕니다.
- 폰트: 온라인에서 Pretendard(jsDelivr)·Noto Serif KR(Google Fonts)을 불러오고, 오프라인에서는 시스템 한글 폰트로 자연스럽게 대체됩니다.
- 오프라인 `file://` 미리보기도 동작합니다 (`data/products-data.js` 폴백 + 상대 경로만 사용).

## GitHub Pages 배포 (승인 후)

1. `marux3000-ops/salimpick-links` 저장소를 만들고 이 폴더의 내용물을 push합니다.
2. 저장소 **Settings → Pages → Build and deployment**: Source `Deploy from a branch`, Branch `main` / `/ (root)` → Save.
3. 1~3분 뒤 `https://marux3000-ops.github.io/salimpick-links/`에서 확인합니다.
