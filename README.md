# 부동산 계산소 — 부동산·금융 미니 계산기 (계산기 8종)

대환대출 손익분기, 상가 임대수익률, 상가 경매 실질 수익률, 취득세, 양도소득세, 전세대출 한도, 건강보험료, 부동산 중개보수를 계산하는 정적 웹사이트입니다.
순수 HTML/CSS/JS로 만들어져 GitHub Pages, Cloudflare Pages, Netlify 등 무료 호스팅에 폴더째 올리면 바로 동작합니다.
외부 라이브러리·웹폰트·이미지 요청이 없고, 회원가입·서버·개인정보 수집도 없습니다(상가 경매 페이지에만 GA4 태그 포함).

## 구성

```
realestate_calc/
├─ index.html              허브(홈) — 계산기 8종 안내, 계산 기준, FAQ
├─ daehwan.html           ① 대환대출 손익분기 계산기 + 해설/예시/FAQ
├─ rental-yield.html      ② 상가·수익형 부동산 임대수익률 계산기 + 해설/FAQ
├─ acquisition-tax.html   ③ 경매·매매 취득세 간이 계산기 + 세율표/FAQ
├─ yangdo-tax.html        ④ 양도소득세 계산기 (2026~2027 주택 기준, 단일 파일·자체 스타일)
├─ jeonse-loan.html       ⑤ 전세대출 한도·이자 계산기 (버팀목·HF·HUG·SGI)
├─ health-insurance.html  ⑥ 건강보험료 계산기 (지역가입자·부동산 재산 반영)
├─ brokerage-fee.html     ⑦ 부동산 중개보수(복비) 계산기
├─ commercial-auction-roi-calculator.html  ⑧ 상가 경매 실질 수익률·대출 시뮬레이터 (실투자금·월 순수익·레버리지 전후 ROE, GA4 포함)
├─ about.html              사이트 소개·문의·면책
├─ privacy.html           개인정보처리방침(애드센스 쿠키 고지 포함)
├─ 404.html               오류 페이지(스타일 내장)
├─ robots.txt / sitemap.xml
├─ assets/style.css       공통 스타일(라이트/다크 자동, 모바일 카드형 표)
├─ assets/app.js          계산 로직 3종 + 화면 연결
├─ assets/og.png          SNS 공유 이미지(1200×630)
├─ .gitignore             preview*.png 제외
├─ preview.png            데스크톱+모바일 합성 미리보기 (로컬 전용, 배포 안 함)
├─ preview-desktop.png    데스크톱 1280px 화면 (로컬 전용)
└─ preview-mobile.png     모바일 390px 화면 (로컬 전용)
```

## 로컬에서 보기

```bash
cd realestate_calc
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/index.html
```

`index.html`을 파일로 직접 열어도 계산은 되지만, 상대 경로·앵커 확인은 로컬 서버가 편합니다.

## 배포 (현재 운영 중)

- **공개 주소**: https://xhakr007-stack.github.io/realestate-calc/
- **저장소**: https://github.com/xhakr007-stack/realestate-calc (public, `main` 브랜치 `/` 루트 → GitHub Pages)
- 이 폴더를 그대로 `git push`하면 몇 분 안에 반영됩니다. (`preview*.png`는 `.gitignore`로 제외)

### Cloudflare Pages (도메인 없이 무료, 대안)
1. Cloudflare 대시보드 → Workers & Pages → Create → Pages → Upload assets
2. `realestate_calc` 폴더를 통째로 업로드
3. `https://<프로젝트명>.pages.dev` 주소가 바로 발급됨

### GitHub Pages (현재 방식)
1. 저장소 `realestate-calc`에 폴더 내용을 그대로 푸시
2. Settings → Pages → Source: `Deploy from a branch` / Branch: `main` / `/ (root)`
3. `https://xhakr007-stack.github.io/realestate-calc/` 로 열림 (반영까지 1~3분)

### 커스텀 도메인
애드센스 승인과 검색 유입에는 자체 도메인이 유리합니다. 도메인 구입 후 호스팅의 Custom domain에 연결하면 됩니다(연 1만 원대).

## 배포 후 남은 것 (애드센스)

| 위치 | 현재 값 | 바꿀 값 |
|---|---|---|
| 각 페이지 `<head>` 주석 안 애드센스 스크립트 | `ca-pub-XXXXXXXXXXXXXXXX` | 애드센스 게시자 ID |
| 광고 자리(`<aside class="ad-slot">`) | “광고 영역” 문구 | 애드센스 광고 단위 코드 |
| 루트 `ads.txt` (미생성) | — | `google.com, pub-…, DIRECT, f08c47fec0942fa0` |

도메인·이메일·canonical·sitemap은 배포 URL(`https://xhakr007-stack.github.io/realestate-calc/`)로 이미 반영했습니다. 자체 도메인을 붙이면 위 URL들을 새 도메인으로 다시 바꿔야 합니다.

`404.html`의 링크는 `/realestate-calc/...`로 하위 경로를 포함합니다. 자체 도메인을 붙이면 `/...`로 고쳐야 합니다.

## 애드센스 신청 순서

1. 위 배포를 마치고 사이트가 정상적으로 열리는지 확인
2. Google 애드센스 → 사이트 추가 → 도메인 입력 → 소유권 확인(HTML 태그 또는 DNS)
3. `ads.txt`가 필요하면 루트에 `google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0` 형식으로 추가(게시자 ID는 본인 값)
4. 심사 통과 후 각 페이지 `<head>`에 애드센스 스크립트 삽입, 광고 자리 주석 위치에 광고 단위 코드 삽입
5. 광고 자리는 높이가 고정되어 있어(CLS 방지) 코드를 넣어도 레이아웃이 밀리지 않습니다

심사에는 보통 2~4주가 걸리고, 콘텐츠가 얇으면 반려됩니다. 이 사이트는 계산기 3종 각각에 해설·표·FAQ를 넣어 두었으니, 글을 2~3편 더 붙이면 통과 가능성이 올라갑니다.

## 계산 기준 (2026년 현행)

- **취득세**: 지방세법 제11조(1주택 6억 이하 1% / 6억 초과~9억 이하 `(가액×2/3억−3)%` / 9억 초과 3%), 제13조의2(조정대상지역 2주택 8%·3주택 이상 12%, 그 밖의 지역 3주택 8%·4주택 이상 12%), 제151조(지방교육세), 농어촌특별세법 제5조(85㎡ 초과 0.2%, 중과 0.6%·1.0%). 비주택 4.6%.
- **대환대출**: 원리금균등·원금균등·만기일시 상환을 월별로 시뮬레이션해 이자 차액을 누적. 중도상환수수료는 잔액×수수료율, 부대비용은 입력값.
- **임대수익률**: 실효 임대료(공실률 반영)에서 연간 비용과 이자를 빼 연 순수익을 구하고, 취득원가·실투자금 대비 수익률을 각각 계산.
- 반영하지 않는 것: 지자체 조례 가감, 개별 감면(일부), 법인 취득, 금융기관별 우대금리·실제 인지세·채권 할인료.

### 세율이 바뀌면
`assets/app.js`의 `baseHomeRate()`(1주택 기본세율)와 `heavyHomeRate()`(다주택 중과), 그리고 `acquisition-tax.html`의 세율 표를 함께 고치면 됩니다. 계산기는 HTML에 미리 계산된 예시값이 들어 있어 자바스크립트가 꺼져 있어도 화면이 비지 않습니다.

## 검증 결과 (2026-12-09)

- 계산 20개 케이스(대환 6·취득세 10·임대수익률 4)를 별도 구현과 대조 — **20/20 일치**
  - 참고: 7억 원 1주택 85㎡ 이하 = 12,833,590원(1.6667%), 8억 원 85㎡ 초과 = 22,133,040원, 조정지역 2주택 5억 원 = 42,000,000원(8.4%)·85㎡ 초과 45,000,000원, 12% 중과 5억 원 85㎡ 초과 = 67,000,000원, 상가 5억 원 = 23,000,000원
- 화면 폭 320·360·390·414·768·1024·1280·1440px에서 가로 스크롤 없음
- 콘솔 오류 0건, 중복 id 0건, 내부 링크 정상
- 다크 모드(시스템 설정) 확인
- 검증 환경: Chromium 159(헤드리스) — `preview*.png`도 같은 환경에서 촬영


## 계산기 4종 추가 (2026-12-13)

`yangdo-tax.html`, `jeonse-loan.html`, `health-insurance.html`, `brokerage-fee.html`은 계산 로직·스타일을 각 파일 안에 그대로 담은 단일 파일 계산기입니다.
사이트 톤을 맞추기 위해 각 파일 `<head>`에 canonical·OG 메타와 공통 상단 내비게이션(`.rk-` 접두사)·하단 푸터만 덧붙였고, 계산기 내부 마크업과 스크립트는 원본 그대로입니다.
