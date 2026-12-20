# 국어 문법 퀴즈로 배우자 — 1단계 품사

국어 문법 퀴즈로 배우자 1단계 품사 학습 웹앱(PWA) — 품사 40단계 200문항.
- 단원별 색상 테마: 1단계 품사 = 에메랄드/민트 (`data-unit` + `--u-*` 변수, 라이트/다크 모두 명암비 4.5 이상). 2·3·4단원 팔레트는 다시 넣을 때를 위해 CSS에 남겨 두었습니다.
- 2·3·4단원(형태소·단어의 형성·용언의 활용) 원본 문항은 `apps/korean-grammar/work/excluded_units_2_3_4.json`에 백업되어 있고(기존 `excluded_units_3_4.json`도 그대로 보존) 현재 앱에는 1단계 품사만 들어 있습니다.

- 주소(게시 예정): https://nsw9871.github.io/korean-grammar/
- 설치: 브라우저에서 열고 "홈 화면에 추가"를 누르면 앱처럼 실행됩니다.
- 오프라인 지원: 서비스 워커가 네트워크 우선/캐시 폴백으로 동작합니다.
- 이 폴더의 `index.html`은 손으로 고치지 말고 원본(`apps/korean-grammar/index.html`)에서
  `python3 apps/korean-grammar-web-sync.py`로 다시 만듭니다. 웹 전용 기능(방문자 수·의견 창·SEO)은
  모두 이 동기화 스크립트가 주입합니다.

## 방문자 수
- 집계 서비스: **abacus.jasoncameron.dev** (무료 공개 카운터, 계정·서버 불필요, CORS 허용)
- 네임스페이스/키: `nsw9871-korean-grammar` / `visits`
- 페이지가 열릴 때마다 `https://abacus.jasoncameron.dev/hit/nsw9871-korean-grammar/visits`를 한 번 호출해
  카운트를 1 올리고, 응답 JSON의 `value`를 화면 아래 **"지금까지 N명이 방문했어요"**로 표시합니다.
  한도 초과 등으로 올리지 못하면 읽기(`/get/...`)만 다시 시도하고, 그것도 실패하면 문구를 조용히 숨깁니다.
- **확인(올리지 않고 읽기)**: https://abacus.jasoncameron.dev/get/nsw9871-korean-grammar/visits → `{"value": N}`
- 서비스 안내: https://jasoncameron.dev/abacus/ (같은 네임스페이스의 키를 더 만들거나 관리할 때)

## 의견 남기기 (피드백)
- 앱 아래 **💬 의견 남기기** 버튼을 누르면 창이 열리고, Google Form을 iframe으로 띄웁니다.
  (창 아래 "새 창에서 의견 남기기" 링크도 함께 있어 iframe이 막혀도 제출할 수 있습니다.)
- Google Form: **고등 국어 문법 — 의견 남기기**
  - 학생용 응답 링크(로그인 불필요): https://docs.google.com/forms/d/e/1FAIpQLSeZaHY5DbaukFyjNwPc3AE969OYwCFloTEDoYC0PBiFpauSnA/viewform
  - 질문: 이름 (선택, 단답형) / 의견 (필수, 장문형). 이메일 수집 안 함.
  - 응답 확인·수정(NAM님 Google 계정): https://docs.google.com/forms/d/1UO0uqYKS3NT-ixaiIlTVcS0HsvBvhlC0WjrjerQymyQ/edit
    (앱에서는 응답 탭, 또는 `gog forms responses list 1UO0uqYKS3NT-ixaiIlTVcS0HsvBvhlC0WjrjerQymyQ`)
- 응답 시트: **고등 국어 문법 — 의견 응답**
  https://docs.google.com/spreadsheets/d/1rIhW2rMC2Xz8wJFP3uTfKsvQTWPwGL3QK_9qXuwbmTM/edit
  - Google Forms API는 폼–시트 자동 연결(`linkedSheetId`)을 바꾸는 기능을 제공하지 않습니다.
    그래서 `work/sync_feedback.py`가 Forms 응답을 읽어 시트에 옮겨 적습니다.
    ```
    python3 apps/korean-grammar-web/work/sync_feedback.py
    ```
    (처음 한 번은 시트 머리글을 쓰고, 이미 옮긴 응답은 responseId로 걸러 중복을 막습니다.)
  - 자동 옮김 예약 작업(초안 작성됨, 등록은 아직 안 됨): `scheduled-actions/💬-문법-의견-시트-동기화` —
    매일 20:00에 `check.sh`가 시트에 없는 새 응답을 발견할 때만 실행되어 위 스크립트를 돌리고 의견을 알립니다.

## 검색 노출 (SEO)
- `<head>`: 검색용 `<title>`, `description`, `keywords`, `canonical`, Open Graph(`og:title/description/type/url/image`),
  `twitter:card`, JSON-LD `LearningResource`(무료·한국어·고등학생 audience).
- `<body>` 맨 앞: 크롤러용 정적 `<h1>고등 국어 문법 44단계 220문항 무료 연습</h1>`과 소개문(시각적으로는 숨김).
- `robots.txt`: 전체 크롤 허용 + `Sitemap: https://nsw9871.github.io/korean-grammar/sitemap.xml`
- `sitemap.xml`: 게시 예정 주소 1개 URL.
- 게시 후 검색 등록:
  1. Google Search Console → URL 접두어 `https://nsw9871.github.io/korean-grammar/` 추가 → 소유 확인(HTML 태그/파일) → `sitemap.xml` 제출.
  2. 네이버 서치어드바이저 → 사이트 등록(같은 주소) → 소유 확인 → 사이트맵 `sitemap.xml` 제출.
  - 소유 확인용 HTML 파일을 받았다면 이 폴더 맨 위(`apps/korean-grammar-web/`)에 그대로 두고 푸시하면 된다.
    메타 태그 방식이면 그 코드를 `korean-grammar-web-sync.py`의 `SEO_META`에 넣는다.

## 검증
- `python3 apps/korean-grammar-web/work/verify.py` — 원본 미니앱의 244개 검사(40단계 200문항·저장 키·단원 테마 명암비·2·3·4단원 백업·order 가로 배치·띄어쓰기·관형사/수관형사 기준·동작 등)를 웹 버전에 그대로 실행.
- `python3 apps/korean-grammar-web/work/verify_web.py` — 웹 전용 기능(방문자 수·의견 창·SEO·동기화) 검사.
