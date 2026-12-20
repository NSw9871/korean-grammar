# 국어 문법 퀴즈로 배우자 — 1단계 품사

국어 문법 퀴즈로 배우자 1단계 품사 학습 웹앱(PWA) — 품사 40단계 200문항.
- 단원별 색상 테마: 1단계 품사 = 에메랄드/민트 (`data-unit` + `--u-*` 변수, 라이트/다크 모두 명암비 4.5 이상). 2·3·4단원 팔레트는 다시 넣을 때를 위해 CSS에 남겨 두었습니다.
- 2·3·4단원(형태소·단어의 형성·용언의 활용) 원본 문항은 `apps/korean-grammar/work/excluded_units_2_3_4.json`에 백업되어 있고(기존 `excluded_units_3_4.json`도 그대로 보존) 현재 앱에는 1단계 품사만 들어 있습니다.

- 주소(게시 예정): https://nsw9871.github.io/korean-grammar/
- 설치: 브라우저에서 열고 "홈 화면에 추가"를 누르면 앱처럼 실행됩니다.
- 오프라인 지원: 서비스 워커가 네트워크 우선/캐시 폴백으로 동작합니다.
- 이 폴더의 `index.html`은 손으로 고치지 말고 원본(`apps/korean-grammar/index.html`)에서
  `python3 apps/korean-grammar-web-sync.py`로 다시 만듭니다. 웹 전용 기능(방문자 수·의견 창·실시간 순위표·SEO)은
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
- 앱 아래 **💬 의견 남기기** 버튼(또는 홈 화면 맨 위의 **💬 의견** 칩)을 누르면 창이 열리고, Google Form을 iframe으로 띄웁니다.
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

## 실시간 순위표 (랭킹)
- 앱 아래 **🏆 순위표** 버튼(또는 홈 화면 맨 위의 **🏆 순위표** 칩)을 누르면 실시간 TOP 10과 내 순위 창이 열립니다.
  - 상단 칩(#wgtop, 상태바 바로 아래 오른쪽)은 첫 화면에서 스크롤 없이 보이며, 홈(지도) 화면에서만 보이고 문제 풀이·결과 화면에서는 숨겨집니다.
  - 로그인 없이 바로 풀다가 **순위표에 오르고 싶을 때만** 닉네임(2~12자)과 숫자 4자리 PIN을 정해 올립니다.
  - 닉네임과 PIN해시(16자리 16진수, PIN 원문은 저장·전송하지 않음)는 이 기기의 `localStorage` 키 `kg.rank.v1`에 저장됩니다(`kg.v1.*` 학습 기록 지우기와 분리).
  - 등록한 뒤에는 문제 세트를 끝낼 때(`result` 화면)와 순위표를 열 때마다 점수(XP·완료 단계·최고 연속 정답)를 자동으로 올립니다. 같은 점수는 다시 올리지 않습니다.
  - 같은 닉네임으로 다시 올릴 때 PIN해시가 같으면 점수를 갱신하고, 다르면 "이미 사용 중인 닉네임이거나 PIN이 달라요"라고 안내합니다.
  - 창의 "다른 닉네임으로 바꾸기"를 누르면 이 기기의 연결만 풀립니다(순위표 기록은 남음).
- 구성: **Google Sheets + Google Apps Script 웹 앱**
  - 스프레드시트: **고등 국어 문법 — 실시간 순위표**
    https://docs.google.com/spreadsheets/d/1RQ0a8bIaWpRpdLLZhO389jaHtwt3zRwwwKXJTELLo44/edit
    - 탭 `순위표`, 컬럼: `닉네임 | PIN해시(4자리) | XP | 완료단계 | 최고연속 | 갱신시각`(갱신시각은 KST `yyyy-MM-dd HH:mm:ss` 글자)
    - 의견 응답 시트(`고등 국어 문법 — 의견 응답`)와는 별도 시트입니다.
  - Apps Script 프로젝트: **고등 국어 문법 — 실시간 순위표 API** (소유자 `ssukwon78@gmail.com`)
    - 코드 사본: `apps/korean-grammar-web/work/rank-apps-script.gs` (편집기 `Code.gs`와 같은 내용)
    - 배포: 웹 앱 · 실행 주체 `나(ssukwon78@gmail.com)` · 액세스 권한 `모든 사용자` · 버전 2
    - 웹 앱 URL: https://script.google.com/macros/s/AKfycbxBJ9--8iGxRm_krUa_k_tVaCus8TYi4lQ8g31UpENiqTfVNFTCkVn98wj0oPJYU9aIUg/exec
    - 이 주소는 `korean-grammar-web-sync.py`의 `RANK_API_URL`에 들어 있습니다(바꿀 때는 여기만).
  - API
    - `doGet`: `?action=rank`(기본) → `{ok, top(TOP 20: rank·nick·xp·doneCount·streak·updatedAt), total, me(요청 nick의 순위 또는 null), serverTime}`. 정렬은 XP 내림차순 → 완료단계 내림차순 → 갱신시각 오름차순. `callback=`을 붙이면 JSONP로 같은 JSON을 감싸 돌려줍니다.
    - `doPost`(JSON 본문 `{nick, pinHash, xp, doneCount, streak}`, `Content-Type: text/plain`로 preflight 없이 전송) 또는 `doGet ?action=submit&...`(JSONP 대비) → 같은 시트를 갱신하고 최신 `top`·`total`·`me`를 반환합니다.
    - 검증: 닉네임 2~12자(한글·영문·숫자·`_ . - 공백`), pinHash 8~64자리 16진수, XP 0~100000, 완료단계 0~40, 최고연속 0~200, 한 번의 갱신에서 XP +5000·완료단계 +20 초과 거절(`too_fast`), 점수는 줄지 않고 최댓값 유지, `LockService` 잠금으로 동시 등록을 직렬 처리.
    - 응답 헤더에 `Access-Control-Allow-Origin: *`가 붙어 브라우저 `fetch`로 읽을 수 있습니다. 실패하면 앱이 JSONP(`<script>`)로 한 번 더 시도합니다.
  - 확인(테스트 행은 확인 후 시트에서 지웠습니다):
    ```
    curl -L 'https://script.google.com/macros/s/AKfycbxBJ9--8iGxRm_krUa_k_tVaCus8TYi4lQ8g31UpENiqTfVNFTCkVn98wj0oPJYU9aIUg/exec?action=rank'
    ```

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
- `python3 apps/korean-grammar-web/work/verify_web.py` — 웹 전용 기능(방문자 수·의견 창·실시간 순위표·상단 바로가기 칩·SEO·동기화) 검사 — 112개.
