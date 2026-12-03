# My Launchpad — 미션 제출 보고서 (Build Log + 프로젝트 요약)

- 앱: **My Launchpad** (Ammora 런치패드, Next.js 15 App Router, GIWA Sepolia 91342, 기본 DEMO)
- 배포 URL: <https://my-launchpad-brown.vercel.app/>
- 저장소: `poohlovekh-lab/my-launchpad` (`main`)
- 검사 시각: 2026-12-03 20:55–21:20 KST (배포 URL 직접 접속 검사)
- 검사·수정 커밋: `cb867a6` → `738dec2`
- 스크린샷: `docs/qa-screenshots/` (11장)

## 0. 한 줄 요약

27개 라우트 전부 HTTP 200으로 렌더링되고, 12개 사용자 여정의 주 동선이 DEMO 범위 안에서 끝까지 동작한다.
배포된 화면에서 **레이아웃/기능 결함 7건**을 실제로 재현해 원인을 고치고 `main`에 푸시했으며, Vercel 재배포 후 같은 화면에서 재검증했다.
라이브 기능(실제 배포·서명·발행)은 설계대로 `SETUP_REQUIRED`/`BLOCKED` 상태로 남아 있고, 어떤 화면에서도 성공한 척하지 않는다.

---

## 1. Build Log (실제 수행 순서)

| 시각 (KST) | 단계 | 내용 · 근거 |
| --- | --- | --- |
| 20:55 | 착수 | 저장소 상태 확인. `main` = `cb867a6 feat: initial My Launchpad Next.js 15 app (27 routes, Ammora SDK 0.3.9)`, 작업 트리 깨끗 |
| 20:56 | HTTP 스윕 1차 | 27개 라우트 + 동적 fixture 인스턴스 + API 3종 curl. 전부 200, `Application error`/Next 404 텍스트 0건. TTFB 0.13–0.27s |
| 20:56 | 브라우저 검사 (데스크톱 1920×993) | `/` — featured 4개, market summary, 탭/정렬/검색/테이블↔그리드/페이지네이션 동작 확인. **결함 발견**: 테이블·그리드 전환 아이콘이 3.5px로 찌그러져 빈 사각형처럼 보임. 헤더 전역 검색창이 27px 원형으로 잘림 |
| 20:59 | 토큰 상세 | `/launch/91342/0x36f2…93ad` — Lightweight Charts 캔들/라인 렌더, 1D 전환 시 OHLC 버킷 변경(2026-12-03 19:00 UTC), `SETUP_REQUIRED_ADVANCED_CHARTS_ACCESS` 라벨, 6.5 WETH 진행률 5.86/6.5 = 90.2%, SBLE는 "Own target 0.061/0.05 WETH"로 별도 표기 |
| 20:59 | 매수 리뷰 흐름 | Review order → 수수료 0.0005 WETH·최소수령 5,804,805.82 NMBC·슬리피지 1%·만료 20분 표시 → Record DEMO fill → `demo-abcb3491c56e3e` 로컬 기록, "no transaction was sent" 명시 |
| 21:00 | 생성 흐름 | `/create` 실제 PNG(256×256, 5,551B) 업로드 → 미리보기·sha256·"Local DEMO asset — not eligible as live metadata". Config #6 + 해시 입력 시 "Blocked Config detected"로 Continue 비활성. 위저드 완주 → `/create/result/91342/0x605443dd…?demo=1` |
| 21:01 | 초안/설정 | Save draft → 새로고침 → "Saved draft found / Resume". 설정에서 슬리피지 200→300bps 저장 후 새로고침해도 유지 |
| 21:02 | 목록 페이지 | `/portfolio` `/activity` `/creator` `/revenue` `/vesting` `/liquidity` `/earn` `/operator` `/terminal` 렌더 확인. `/terminal` 203/203 명령 인벤토리 |
| 21:03 | 모바일 390px 검사 | 390×844 뷰포트로 전 페이지 렌더 → **결함 발견**: 헤더가 390px를 넘어(문서 폭 406) "Connect wa…"가 잘리고 DEMO 배지·메뉴 버튼이 겹침 |
| 21:04 | 수정 1 (`500c91b`) | 아이콘 축소 방지, 헤더 검색을 아이콘→패널 방식으로 교체, 홈 검색어 유실(디바운스), 차트 로케일, 설정 0 선행, 베스팅 fixture, 운영자 문구 |
| 21:06 | 재배포 확인 | `/operator` 문구 마커로 약 70초 만에 신규 배포 반영 확인 |
| 21:07 | 재검증 | 아이콘 0건 축소, 토글 버튼 34px. **남은 결함**: 정렬 select가 202px로 부풀어 토글을 23px로 압박 → 원인은 `.select{width:100%}`(unlayered)가 `w-[150px]` 유틸리티를 이기는 것 |
| 21:08 | 수정 2 (`12db3f9`, `8fc0a06`) | 레이어 이동 시도는 실제 출력에 반영되지 않아(증거: 배포 CSS에서 규칙이 여전히 unlayered) 인라인 width + `shrink-0`으로 확정 |
| 21:10 | 수정 3 (`6533d33`) | `.badge`/`.btn`의 `display`도 unlayered라 `hidden sm:inline-flex`, `xl:hidden`이 먹지 않던 문제 → 래퍼 div로 숨김 처리(데스크톱 햄버거·모바일 DEMO 배지 정리) |
| 21:13 | 모바일 재검증 | 390px에서 20개 페이지 전부 `body` 폭 375, 392px를 넘는 요소 0건 |
| 21:15 | 수정 4 (`23e4c7d`) | 모바일 내비게이션에 "Create"가 두 번 나오던 중복 링크 제거 |
| 21:18 | 수정 5 (`738dec2`) | `/terminal` 모듈 select가 1,190px로 부풀어 명령 검색창을 24px로 밀어내던 문제 → 래퍼로 220px 고정, 검색창 970px 복구 |
| 21:19 | 최종 스윕 | 페이지 경로 29개(27개 라우트 + 동적 fixture 인스턴스 2개) 전부 200, API 3종 200, 페이지에서 추출한 내부 링크 45개 전부 200 |

---

## 2. 27개 라우트 검사 결과

모든 라우트를 동적 fixture 파라미터로 직접 호출해 HTTP 상태와 본문을 확인했다(전부 `200`, 오류 문구 0건).
아래 표는 27개 라우트를 모두 덮으며, 동적 라우트 2개(`/liquidity/…`, `/earn/…`)는 서로 다른 fixture 인스턴스로 한 번 더 확인해 총 29개 경로를 호출했다.

| # | 라우트 | HTTP | 실제 확인한 내용 |
| --- | --- | --- | --- |
| 1 | `/` | 200 | Discovery feed · featured 4개 · market summary · 검색/탭/정렬/그리드/페이지네이션 · DEMO 역할 7종 전환 |
| 2 | `/launches` | 200 | 동일 데이터셋, URL 상태(`q`, `tab`, `sort`, `view`, `page`) 보존 |
| 3 | `/watchlist` | 200 | 저장 후 재방문 시 유지, 빈 상태 문구 |
| 4 | `/launch/91342/0x36f2…93ad` | 200 | 차트·거래·졸업 진행률·탭 5종(Chart/Trades/Holders/About/Releases) |
| 5 | `/create` | 200 | 5단계 위저드, 업로더, 6.5 WETH 프리필, Config #6 차단, 초안 저장/재개 |
| 6 | `/create/result/91342/0x605443dd…` | 200 | DEMO 제출 결과·미확정 상태·복구 안내 |
| 7 | `/profile/91342/0x8ad6…a580` | 200 | 공개 프로필(드래프트·비공개 데이터 미노출) |
| 8 | `/portfolio` | 200 | 보유·LP·수수료·락 요약, 행별 valuation coverage 표기 |
| 9 | `/activity` | 200 | 8건 레코드, 종류/상태 필터, CSV 내보내기, coverage 라벨 |
| 10 | `/creator` | 200 | 크리에이터 워크스페이스(런치 3건·수수료·드래프트·셋업 이슈) |
| 11 | `/creator/91342/0x36f2…93ad` | 200 | 런치 매니저 탭(개요/거래·졸업/복구/릴리스 등) |
| 12 | `/revenue` | 200 | 수익 소스·청구 상태, "Claims are disabled in this build" 사유 표시 |
| 13 | `/vesting` | 200 | 활성/완료 락 목록, 진행률 |
| 14 | `/vesting/91342/0x3de4…9600` | 200 | 락 상세·일정·청구 패널·릴리스 이력 |
| 15 | `/liquidity` | 200 | ARL/ALMM 포지션 표(positionKey 잘림 처리 확인) |
| 16 | `/liquidity/91342/arl/arl:0x713e…:0xeb41…` | 200 | 포지션 상세·수명주기 4버튼(사유 표시) |
| 17 | `/liquidity/91342/almm/almm:0x67cb…` | 200 | (16번 라우트의 두 번째 인스턴스) ALMM 포지션 상세 |
| 18 | `/earn` | 200 | 4개 프로그램과 상태(available / setup-required / blocked-by-deployment) |
| 19 | `/earn/vaults/91342/0xb57d…73a0` | 200 | 프로그램 상세·역량 부족 사유 |
| 20 | `/earn/airdrop/91342/0x6395…599c` | 200 | (19번 라우트의 두 번째 인스턴스) Merkle 배분 상세 |
| 21 | `/transactions/91342/0x91f0…362a` | 200 | 검증된 영수증(이벤트 디코딩), 미지의 해시는 "unknown outcome" 처리 |
| 22 | `/settings` | 200 | 언어/테마 고정 사유, 트레이딩 기본값(저장·유지 확인), 로컬 데이터 |
| 23 | `/get-started` | 200 | 지갑·GIWA Sepolia 91342 안내 |
| 24 | `/help` | 200 | 도움말·수수료 설명·문의 부재 명시 |
| 25 | `/terms` | 200 | 초안 표시(승인 전) |
| 26 | `/privacy` | 200 | 초안 표시(승인 전) |
| 27 | `/operator` | 200 | 운영자 표면·서버 변이 403 안내 |
| 28 | `/terminal` | 200 | 203개 명령 인벤토리·모듈 필터·드라이런 |
| 29 | `/rewards` | 200 | "Not configured" 정직 상태(포인트/APR/에어드랍 미표시) |

### API

| 엔드포인트 | 응답 |
| --- | --- |
| `GET /api/health` | `200 {"status":"ok","startId":null,"mode":"demo"}` |
| `GET /api/settings` | `200 {"ok":true,"mode":"demo","brand":{name/tagline/description},"trading":{slippageBps:100,deadlineMinutes:20,…},"chain":…,"graduation":…}` |
| `GET /api/deploy/status` | `200 {"ok":true,"mode":"demo","canDeploy":false,"blockers":["mode","storage","media-provider","operator-auth","graduation-config","sdk-deployment"],"checks":[…"chain":"ready"]}` |

### 링크 무결성

- 페이지 HTML에서 추출한 내부 링크 **45개 전부 200** (토큰 14개, 프로필 3개, 프로그램 4개, 관리 화면 등).
- 존재하지 않는 경로 `/nope` → **404**.
- 동적 라우트에 잘못된 파라미터(`/launch/91342/0xdeadbeef`, `/launch/1/0x36f2…`, `/profile/91342/0x123`, `/transactions/91342/0x1234`, `/vesting/91342/0xabc`)는 **HTTP 200 + 설명형 오류 패널**("Invalid token address …", "Unsupported chain …")을 반환한다. 가짜 성공은 아니지만 상태 코드는 200인 soft-404다(아래 7절 참고).

---

## 3. 12개 사용자 여정 점검

| 여정 | 결과 | 근거 |
| --- | --- | --- |
| `discover-trade` | 통과 | 검색→필터→표/그리드→상세→탭→quote/review→DEMO 영수증 기록. 검색어 입력 버그는 수정 후 6/6자 유지 |
| `save-return` | 통과 | 토큰 저장 → `/watchlist` → 새로고침 후에도 유지 |
| `creator-profile` | 통과 | 토큰 → 공개 프로필 → 생성 런치 3건. 드래프트·비공개 데이터 미노출 문구 확인 |
| `create-resume` | 통과 | Save draft → 새로고침 → "Saved draft found/Resume" → 리뷰 → DEMO 생성 → 결과 → 매니저 |
| `graduation` | 부분 확인 | 매니저 탭·진행률·SBLE(자체 0.05 WETH) vs 표준(6.5 WETH) 구분 확인. 실제 마이그레이션은 배포 미검증으로 차단 |
| `vesting-claim` | 통과(수정 후) | Recipient 역할에서 "Claim 2,461.18 NMBC (DEMO)" → "DEMO claim recorded". 잘못된 수령자·0 청구 문구도 구현되어 있음 |
| `liquidity-exit` | 부분 확인 | 포지션 상세·수명주기 4동작이 사유와 함께 표시(실행은 모듈 미지원으로 차단) |
| `earn-exit` | 부분 확인 | 프로그램 4종의 상태·미비 역량 설명. 예치/청구는 배포 미검증으로 차단 |
| `operator-support` | 통과 | 비권한 접근 시 서버 변이 403 안내, `OPERATOR_TOKEN` 부재 명시 |
| `preferences-help` | 통과 | 트레이딩 기본값 저장·재방문 유지, Help/Terms/Privacy 지갑 없이 접근 |
| `terminal-discovery` | 통과 | 3개 수명주기 열(New 3 / Near 4 / Graduated 3), 203/203 명령·모듈 필터 |
| `rewards` | 통과 | "Not configured" 정직 상태, 포인트·APR·리더보드 미표시 |

---

## 4. 발견·수정 내역 (7건)

| # | 증상 (재현) | 원인 | 수정 | 커밋 | 재검증 증거 |
| --- | --- | --- | --- | --- | --- |
| 1 | 테이블/그리드 전환 아이콘이 3.5×14px로 찌그러져 빈 버튼처럼 보임. 지갑 버튼 라벨이 "Connect b / rowser wallet"로 단어 중간에서 줄바꿈 | 전역 `* { min-width: 0 }` + 아이콘 SVG의 `flex-shrink` 기본값 → 좁은 flex 행에서 축소 | `svg.lucide { flex: 0 0 auto }` | `500c91b` | 축소된 아이콘 0개(전 페이지 스캔), 토글 버튼 34px |
| 2 | 헤더 전역 검색창이 27×36px 원형으로 잘려 사용 불가(1920px 화면에서도) | `max-w-7xl`(1280px) 컨테이너 안에서 헤더 행이 꽉 차 `flex-1` 검색창이 27px까지 축소 | 검색을 아이콘 버튼 + 드롭다운 패널(320px, `Go`)로 교체. `DEMO role` 라벨 nowrap | `500c91b` | 아이콘 클릭 → 패널 열림 → "sable" 제출 → `/launches?q=sable` 1건 |
| 3 | 홈/탐색 검색창에 "nimbus"를 입력하면 6자 중 1자만 남고 URL이 `?q=s`가 됨 | 입력값이 URL searchParams에 직접 바인딩되어 키스트로크마다 `router.replace` → 레이스로 글자 유실 | 로컬 draft 상태 + 250ms 디바운스 후 URL 동기화 | `500c91b` | 6/6자 유지, `?q=nimbus`, 1 launch |
| 4 | 정렬 select가 202px로 부풀고 전환 토글이 23px로 압박됨 | `.select { width: 100% }`가 unlayered 규칙이라 `w-[150px]` 유틸리티를 이김 | 인라인 width + `shrink-0`(토글 그룹 포함) | `8fc0a06` | select 150px, 토글 34px, 그룹 74px |
| 5 | 390px에서 헤더가 화면을 넘어(문서 406px) "Connect wa…" 잘림, DEMO 배지·햄버거가 겹침 | `.badge`/`.btn`의 `display`도 unlayered → `hidden sm:inline-flex`, `xl:hidden` 무효 | 래퍼 div로 숨김 처리(모바일 배지·데스크톱 햄버거·모바일 워치리스트 아이콘) | `6533d33` | 390px 20개 페이지 전부 body 폭 375, 392px 초과 요소 0건 |
| 6 | 모바일 내비게이션에 "Create"가 두 번 표시 | `MOBILE_NAV`에 이미 있는 항목을 한 번 더 렌더 | 중복 링크 제거 | `23e4c7d` | 컴팩트 내비 링크 4개 |
| 7 | `/terminal` 모듈 필터가 1,190px로 늘어나 명령 검색창이 24px로 밀림 | 4번과 같은 원인(`sm:w-[220px]` 무효) | 래퍼로 폭 고정 | `738dec2` | 검색창 970px, select 220px |

추가로 같은 커밋에서 고친 사소한 결함:

- 차트 시간축이 브라우저 로케일을 따라 "3월"로 표시 → `localization.locale = 'en-US'`(영문 UI 일관성).
- 설정의 숫자 입력을 비우면 `0`이 남아 "0200"처럼 앞자리 0이 붙던 문제 → 0일 때 빈 문자열 표시.
- 베스팅 fixture가 `claimed(10,000) > vested(5,461)`인 모순 상태여서 Recipient 시나리오의 "자격 있는 청구"가 영원히 0이었다 → `claimed 3,000`으로 정정(청구 가능 2,461.18 NMBC).
- 역할과 무관하게 "Authorized operator"라는 eyebrow → "Operator surface · DEMO"(바로 아래 안내문과 일치).

### 중간에 실패한 접근 (기록)

- Tailwind의 `@layer components`로 기본 폼 스타일을 감싸 유틸리티가 이기게 하려 했으나, 배포된 CSS에서 해당 규칙이 여전히 unlayered로 출력되어 효과가 없었다(커밋 `12db3f9`). 원인 규명 대신 확실한 방법(인라인 width/래퍼)으로 대체했고, 그 사실을 여기에 남긴다.

---

## 5. 뷰포트 검사

| 뷰포트 | 방법 | 결과 |
| --- | --- | --- |
| 데스크톱 1920×993 | 실제 브라우저 | 문서 폭 1905px(가로 스크롤 없음), 축소 아이콘 0개, 헤더 요소가 1280px 컨테이너 안에 정상 배치 |
| 모바일 390×844 | 배포 URL을 390px 폭 프레임으로 렌더(동일 오리진) | 20개 페이지 전부 body 폭 375px, 뷰포트를 넘는 요소 0건. 표는 카드 내부 가로 스크롤로 처리됨 |

스크린샷(저장소 `docs/qa-screenshots/`):

1. `01-desktop-home.png` — 데스크톱 홈(수정 후: featured·요약·표·역할 전환)
2. `02-desktop-token-15m-candles.png` — 토큰 상세 15M 캔들
3. `03-desktop-token-after-fix.png` — 수정 후 토큰 상세(차트·졸업·거래 패널)
4. `04-desktop-create-upload-preview.png` — 실제 이미지 업로드 미리보기
5. `05-desktop-liquidity.png` — 유동성 포지션 표
6. `06-mobile390-home-after-fix.png` — 390px 홈(수정 후)
7. `07-mobile390-token-after-fix.png` — 390px 토큰 상세(수정 후)
8. `08-desktop-header-after-fix.png` — 수정 후 헤더
9. `09-mobile390-header-before-fix.png` — 수정 전 390px 헤더(잘림 증거)
10. `10-desktop-viewtoggle-before-fix.png` — 수정 전 전환 버튼(아이콘 축소 증거)
11. `11-desktop-home-before-fix.png` — 수정 전 데스크톱 홈(빈 전환 버튼·27px 검색창 증거)

---

## 6. 남아 있는 `SETUP_REQUIRED` / `BLOCKED`

배포된 `/api/deploy/status`가 실제로 보고하는 값: `canDeploy: false`, `blockers = [mode, storage, media-provider, operator-auth, graduation-config, sdk-deployment]`, `chain = ready`.

| 항목 | 상태 | 내용 |
| --- | --- | --- |
| 애플리케이션 모드 | blocked | DEMO 모드 — 라이브 Create·배포 불가(설계) |
| 내구성 저장소 | missing | 호스트가 읽기 전용이라 `/tmp` 임시 저장(휘발성) |
| 미디어 저장소 | missing | Cloudinary/Supabase/Pinata 미연결, 익명 읽기 검증 없음 |
| 운영자 인증 | missing | `OPERATOR_TOKEN` 미설정 → 모든 변이 403 |
| 졸업 Config | blocked | 6.5 WETH는 권장 목표일 뿐(`registeredConfigId: null`), Config #6 격리 |
| SDK 배포 검증 | blocked | SDK 0.3.9 타입만 사용, 배포 증명·역할 검증 없음 |
| TradingView Advanced Charts | blocked | 라이선스 자산 없음 → `SETUP_REQUIRED_ADVANCED_CHARTS_ACCESS` 라벨 + Lightweight Charts 프리뷰 |
| 인덱서/OHLCV·홀더 분석 | missing | 픽스처만, 라이브는 `unavailable` |
| 리워드 프로그램 | not configured | 포인트·APR·에어드랍 미표시 |
| 약관·개인정보·지원 채널 | draft | 대표자·관할·연락처·문의 채널 미확정 |

---

## 7. 한계와 후속 후보

- **로컬 빌드/테스트 미실행**: 검사 환경에 Node가 없어 `tsc --noEmit`, `next build`, `npm run test:domain`을 직접 돌리지 못했다. 대신 5회 푸시 각각에 대해 Vercel 프로덕션 빌드가 성공하고 새 커밋이 서빙되는 것을 마커로 확인했다(Next 빌드의 타입 검사 포함). 도메인 테스트 수트 결과는 이 보고서가 주장하지 않는다.
- **실제 지갑 연결 미검증**: 원격 브라우저에 EIP-6963 지갑이 없어 팝오버의 "No EIP-6963 wallet announced itself yet"까지만 확인했다. 네트워크 전환·서명은 코드 경로만 존재한다.
- **모바일 검증 방식**: 기기 에뮬레이션 도구가 없어 390px 폭 프레임으로 실제 배포 페이지를 렌더해 측정했다(미디어 쿼리 기준은 동일).
- **soft-404(후속 후보)**: 잘못된 동적 파라미터가 200 + 설명 패널을 반환한다. 설계 의도(친절한 오류 패널)로 판단해 바꾸지 않았으나, 검색엔진·모니터링 관점에서 `notFound()`로 404를 내고 싶다면 별도 결정이 필요하다.
- **차트 가격축 자릿수**: WETH 가격이 12자리 소수로 표시돼 축 폭을 많이 쓴다. 정확성 문제는 아니며, 필요하면 축 포맷을 압축 표기로 바꿀 수 있다.

---

## 8. 프로젝트 요약 (제출용)

**My Launchpad**는 Ammora SDK 0.3.9 기반 런치패드의 프론트엔드로, GIWA Sepolia(91342)에서의 토큰 발견·본딩커브 거래·6.5 WETH 졸업 정책·크리에이터 도구를 DEMO 데이터로 완성한 27-라우트 Next.js 15 앱이다.

- **발견/거래**: 홈·탐색·터미널이 같은 검증된 토큰 식별자를 공유하고, 필터 상태를 URL에 보존한다. 토큰 상세는 Lightweight Charts 프리뷰(1M–1D, 캔들/라인, 거래량, 접근성 OHLC 요약)와 bigint 기반 견적·리뷰·로컬 영수증을 제공한다.
- **졸업 정책**: 6.5 WETH를 권장 목표로만 표시하고, 기존 런치(SBLE)의 자체 목표(0.05 WETH)를 6.5로 재표기하지 않는다. Config #6은 격리되어 생성이 차단된다.
- **크리에이터**: 5단계 생성 위저드(업로드→정책→배분→리뷰→결과), 초안 저장/재개, 런치 매니저, 수익·베스팅·유동성·프로그램 화면.
- **정직성 원칙**: DEMO/라이브를 화면마다 분리하고, 데이터가 없으면 `Unavailable`, 자격이 없으면 사유, 설정이 없으면 `Not configured`를 보여준다. 어떤 화면도 서명·전송·배포를 성공한 것처럼 꾸미지 않는다.
- **이번 검사에서의 기여**: 배포된 실물 화면에서 아이콘 축소·헤더 검색 붕괴·검색어 유실·모바일 가로 넘침·터미널 필터 붕괴 등 7건을 재현해 고쳤고, 27개 라우트·45개 내부 링크·12개 여정·2개 뷰포트를 실제 응답과 스크린샷으로 확인했다.
