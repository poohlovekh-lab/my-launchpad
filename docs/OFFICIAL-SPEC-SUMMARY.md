# 아모라 공식 문서·스펙 수집 요약

수집 시각: 2026-12-03 (UTC) · 출처: `docs.ammora.org` · 원문 스냅샷: `docs/sources/` · 잠금 기록: `docs/source-lock.json`

> 이 문서는 `docs/sources/`에 **원문 그대로** 저장된 파일을 요약한 것이다. 수치·주소·이름은 원문에서 그대로 옮겼고, 원문에 없는 내용은 넣지 않았다.
> `docs/sources/` 아래 파일은 손으로 편집하지 않는다. 갱신이 필요하면 `docs/fetch_sources.py`(본 목록 21개)와 `docs/fetch_supplementary.py`(보조 3개)를 다시 실행하면 `source-lock.json`이 새로 만들어진다.

---

## 1. 수집 결과

| 구분 | 개수 | 결과 |
| --- | --- | --- |
| 지시된 수집 대상 URL | 21 | **21/21 HTTP 200**, 실패 0건 |
| 합계 바이트 | 756,203 bytes | 각 파일 SHA-256 기록 |
| 보조 수집(공식 빌드 프롬프트가 지목한 참조) | 3 | 전부 HTTP 200 |

지시 목록 외에 `build-launchpad.md`의 "Read the authoritative inputs" 목록과 §1 설치 절차가 직접 지목한 3개를 `source-lock.json`의 `supplementary` 항목으로 따로 기록해 두었다(본 목록 21개와 섞지 않음).

- `sources/launchpad/start-local.mjs` — Next.js 로컬 기동 참조 스크립트 (7,236 bytes)
- `sources/launchpad/README.md` — 로컬 기동 계약·health route 설명 (5,430 bytes)
- `sources/demos/launchpad.html` — 6개 화면 레이아웃 참조 데모 (13,165 bytes, 시각 참조용이며 실제 데이터 아님)

저장 파일 목록(전부 200):

| path | bytes | sha256 (앞 12자) |
| --- | ---: | --- |
| `sources/llms.txt` | 23,978 | `132c03243b1a` |
| `sources/ai/permissions.md` | 10,670 | `88b52a81f36c` |
| `sources/ai/build-launchpad.md` | 190,630 | `f05942ced965` |
| `sources/ai/launchpad-pages.json` | 21,653 | `5e3aef35b87b` |
| `sources/ai/launchpad-pages.md` | 14,380 | `d71d18a70ce4` |
| `sources/ai/launchpad-screens.json` | 45,668 | `b77a2b2189f2` |
| `sources/ai/launchpad-screens.md` | 46,814 | `a53b3977f1c8` |
| `sources/ai/launchpad-charts.json` | 9,305 | `5496653f0121` |
| `sources/ai/launchpad-charts.md` | 8,036 | `cc9660152a2b` |
| `sources/ai/launchpad-storage.json` | 11,527 | `532de55dba1e` |
| `sources/ai/launchpad-storage.md` | 10,053 | `8a1180e6bd82` |
| `sources/ai/launchpad-graduation.json` | 8,198 | `a4103d8e2f3b` |
| `sources/ai/launchpad-graduation.md` | 13,830 | `9b6bcdded0ff` |
| `sources/ai/launchpad-capabilities.json` | 94,288 | `721fe568e047` |
| `sources/ai/launchpad-capabilities.md` | 41,909 | `916135118495` |
| `sources/examples/manifest.json` | 107,830 | `0392654c1abc` |
| `sources/ai/sdk-quickstart.md` | 6,270 | `fe59ff7379a2` |
| `sources/ai/launchpad.md` | 54,037 | `aa279d624cc3` |
| `sources/ai/fee-sharing.md` | 19,355 | `40e8f10ceedb` |
| `sources/ai/vesting.md` | 12,232 | `e6652993161b` |
| `sources/ai/example-setup.md` | 5,540 | `f96cbd898f99` |

---

## 2. 기준 버전과 기본 스택 (`build-launchpad.md` §1, `sdk-quickstart.md`, `llms.txt`)

- **Ammora SDK 0.3.9**, Math **0.3.0**, **Node 24**(`sdk-quickstart.md`; `launchpad.md`는 Node 22 또는 24 허용)
- 체인: **GIWA Sepolia, chainId 91342**, generation **auto-route** — 테스트넷 프로필이며 메인넷 릴리스가 아니다
- 설치: `npm install --save-exact @ammora-protocol/sdk@0.3.9 viem` (패키지 설치로 예제 CLI 명령이 생기지는 않음)
- 공식 기본 스택 지시: **Next.js App Router, React, strict TypeScript, viem**, 호환 버전 고정 + lockfile 커밋. 기존 호환 스택이 있으면 갈아엎지 않는다
- 기본 브랜드(브랜드 미지정 시): 이름 **"Your Launchpad"**, **영어 UI**, **clean light interface**, **graphite text**, **restrained violet accent**. 이름·로고·테마는 설정 파일 하나에서 편집 가능해야 한다
- DEMO 모드와 GIWA(라이브) 모드를 분리하고, 실패한 라이브 읽기를 목업 값으로 조용히 대체하지 않는다
- 첫 프리뷰 요건: 라벨이 붙은 **가상 토큰 최소 12개**, **커브 자산과 졸업 자산 각각의 상세 화면**, **Preview scenario selector**(visitor / holder / creator / recipient / operator / recovery / data-failure 7종, 전부 가상 역할)

---

## 3. 27개 페이지 라우트 (`launchpad-pages.json`)

`pageCount: 27`, `sdk: 0.3.9`, `chainId: 91342`, `reviewedAt: 2026-11-17`.
`status`: "Application implementation requirements, not already shipped SDK pages or a live qualification" — 즉 **앱이 구현해야 할 요구사항**이며 SDK에 이미 있는 페이지가 아니다.

| # | id | route | 대상 | 요구 핵심 |
| ---: | --- | --- | --- | --- |
| 1 | home | `/` | 방문자 | 첫 화면부터 상품형 디스커버리: featured strip, 시장 요약, 검색/필터/정렬, 표·그리드 피드. 마케팅 히어로나 지갑 요구 없음 |
| 2 | explore | `/launches` | 방문자 | 이름/주소 검색, New·Trending·Near graduation·Graduated 탭, 표/그리드, 필터 패널, 워치리스트, 커서 페이지네이션, URL 상태 보존 |
| 3 | watchlist | `/watchlist` | 방문자/계정 | 카드·상세에서 저장/해제, chain+token 단위 영속. 기본은 브라우저 로컬, 계정 동기화는 인증 백엔드가 있을 때만 |
| 4 | token | `/launch/[chainId]/[token]` | 방문자/트레이더 | 차트·트레이드·홀더·About/할당·릴리스 탭, 소셜/크리에이터, 복사/공유/신고, 졸업 상태, 리뷰 포함 매수/매도. 졸업 후에도 같은 URL 유지 |
| 5 | create | `/create` | 크리에이터 | 상세/이미지/소셜 → 승인된 정책 → 할당/릴리스 → 선택적 첫 매수 → 리뷰 → 승인/생성 → 확인. 비밀 없는 드래프트 저장·재개 시 재검증. 파일 업로드 필수(URL만 대체 금지) |
| 6 | create-result | `/create/result/[chainId]/[hash]` | 크리에이터 | pending/reverted/verified 생성 결과, 영수증에서 실제 토큰 도출, 토큰·매니저 링크, 인덱싱/마이그레이션 재개(재생성 금지) |
| 7 | profile | `/profile/[chainId]/[address]` | 방문자 | 주소 신원, 생성한 런치, 공개 체인 활동, 선택적 서명 프로필. 비공개 드래프트/설정/알림/관리 데이터 노출 금지 |
| 8 | portfolio | `/portfolio` | 연결 계정 | 보유량, 밸류에이션 커버리지, LP 포지션, 청구 가능 수수료·릴리스. 미연결 시 연결 유도. P&L은 비용기준이 조정된 경우만 |
| 9 | activity | `/activity` | 연결 계정 | 본인 트레이드/런치/유동성/청구/대기 작업 필터, 내보내기, 영수증 상세. 저널·인덱싱 커버리지 라벨 |
| 10 | creator | `/creator` | 크리에이터 | 보유 런치 목록, 드래프트, 단계, 수익, 설정 이슈. 수령 수수료와 시장가치 분리 표시 |
| 11 | creator-launch | `/creator/[chainId]/[token]` | 권한 있는 크리에이터 | 개요, 허용된 메타데이터 편집, 거래/졸업 상태, 수수료/수령자, 할당/릴리스, 복구 탭. 불변 경제는 새 정책 필요 |
| 12 | revenue | `/revenue` | 수익 권리자 | FeeVault·Partner·LP·DFS·추천 수익 분리, claimable/received/payout/role, 소스별 청구 리뷰·위임·지급 이력 |
| 13 | vesting | `/vesting` | 수령자/크리에이터 | 받은 락·만든 락, 다음 릴리스, 청구 가능·잔여, 지원되는 독립 락 생성, 각 락 상세 |
| 14 | vesting-lock | `/vesting/[chainId]/[lock]` | 방문자/권한 수령자 | 실제 락 주소·펀딩·토큰·수령자·스케줄/클리프·졸업 시작·릴리스 이력·청구 가능. 해당 프로필의 비가역 제약 표시 |
| 15 | liquidity | `/liquidity` | LP | 사용 가능 풀·계정 포지션, 모델/소유자 라벨, 예치/추가/제거 진입점, 포지션 관리 링크 |
| 16 | liquidity-position | `/liquidity/[chainId]/[model]/[positionKey]` | 권한 있는 포지션 역할 | 자산·레인지/빈·원금·수수료·락, add/remove/claim/close 전체 수명주기. positionKey를 실제 manager/pool/owner/salt 또는 NFT로 해석 |
| 17 | earn | `/earn` | 참여자 | 스테이킹·Vault·프리세일·에어드랍 탐색, 역량/설정 사유 표시, 포지션과 각 프로그램 링크. 수익률 창작 금지 |
| 18 | earn-module | `/earn/[module]/[chainId]/[contract]` | 참여자/운영자 | 모듈 조건, 계정 포지션/할당, 자격/증명, 대기 요청, 예치/참여, 지원되는 withdraw/cancel/refund/claim 전체 경로 |
| 19 | transaction | `/transactions/[chainId]/[hash]` | 계정/공개 뷰어 | 영수증, 컨펌 수, 파싱된 이벤트, 실제 수령량, 익스플로러 링크, 복구 액션. 불명 결과에서 새 전송을 추론하지 않음 |
| 20 | settings | `/settings` | 방문자/계정 | 언어·테마, 거래 기본값, 슬리피지 한도, 지갑/네트워크 제어, 로컬 데이터 초기화. 로컬 설정/공개 프로필/온체인 불변 정책 구분 |
| 21 | getting-started | `/get-started` | 신규 사용자 | 네트워크·지갑 안내, 연결·네트워크 전환, quote 자산·가스 요건, 검증된 테스트넷 펀딩 링크, 원래 작업으로 복귀 링크 |
| 22 | help | `/help` | 방문자 | 런치·거래·졸업·수수료·릴리스 방법, 수수료 설명, 흔한 오류, 상태/복구 도움, 실제 지원·신고 경로. 연락처 창작·비밀 요구 금지 |
| 23 | terms | `/terms` | 방문자 | 소유자가 승인한 실제 서비스 약관, 개정·연락처. 드래프트는 드래프트로 표시하고 승인으로 표현하지 않음 |
| 24 | privacy | `/privacy` | 방문자 | 실제 지갑/프로필/스토리지/분석 관행·보존·연락처를 승인 정책으로 기술. 식별 데이터를 모으면서 익명을 약속하지 않음 |
| 25 | operator | `/operator` | 권한 있는 운영자 | Overview·Launches·Configs/fees·Capabilities·Data health·Reconciliation·Branding·Reports·Deployment 탭. Deployment는 준비도·대상/모드·연결·비용·영속 작업/진행·롤백·최종 Deploy 액션. DEMO 프리뷰는 배포 호출 불가, 서버측 역할 검사 필수 |
| 26 | terminal | `/terminal` | 방문자 | New·Near graduation·Graduated 3열, 컴팩트 카드, 선언된 임계값, 제한된 갱신/페이지네이션·일시정지. 디스커버리와 동일한 검증 데이터 |
| 27 | rewards | `/rewards` | 방문자/계정 | 검토된 프로그램 규칙·자격·산정 기간·본인 포인트 이력·지원되는 보상 청구. 승인 프로그램 없으면 "not configured", 포인트/에어드랍/APR 창작 금지 |

**글로벌 상태 12종**: loading, empty, recoverable error, offline/stale data, invalid chain/address/hash, not found, disconnected when account is required, wrong network, unauthorized, unsupported capability, setup required, pending/reverted/rejected/unknown transaction.

**공유 인터랙션 9종**: 전역 토큰/주소 검색, 지갑 연결·계정 변경·해제·네트워크 전환(return-to-task), 거래 설정과 quote/review/approval/sign/receipt 흐름, 이미지 업로드·메타데이터 검증·재시도, 토큰/주소 복사·canonical URL 공유, 워치리스트 저장/해제, 콘텐츠 신고, 반응형 내비게이션·키보드 접근 다이얼로그, 로컬 풀스택 준비도·영속성·클릭 가능한 프리뷰·인증된 최종 배포.

**내비게이션**
- 데스크톱: Discover · Terminal · Creator workspace · Points/rewards · Portfolio · Create · Connect wallet · More(watchlist, revenue, releases, liquidity, earn, activity, help)
- 모바일: Discover · Terminal · Create · Portfolio · More(creator, watchlist, rewards, revenue, releases, liquidity, earn, activity, help)
- 지갑 메뉴: Public profile · Activity · Settings · Network · Disconnect
- Operator는 자격 역할에만 노출, 직접 URL/API 접근도 권한 검사
- 푸터: Help · Fee explanation · Terms · Privacy · 실제 지원 채널

**제외 기능**: Community 페이지/내비게이션/토큰 토론 탭, 소셜 피드, 댓글, 게시, 채팅, 커뮤니티 모더레이션 인프라. 소유자가 설정한 외부 소셜 링크는 일반 메타데이터로만 허용.

---

## 4. 12개 사용자 여정 (`launchpad-pages.json > journeys`)

| id | 제목 | 핵심 단계 |
| --- | --- | --- |
| `discover-trade` | 신규 방문자 거래 | Home → 검색/필터 → 표/그리드 → 토큰 상세 → 탭 → 연결/전환 후 복귀 → quote/review → 영수증 → 포트폴리오/활동, Back으로 피드 상태 복원 |
| `save-return` | 저장·재방문 | 저장 → Watchlist → 새로고침 → 같은 chain/token 열기 → 해제·빈 상태 확인 |
| `creator-profile` | 크리에이터 확인 | 토큰 → 공개 프로필 → 다른 런치, 드래프트/비공개 데이터 미노출 검증 |
| `create-resume` | 생성·재개 | 목록 → Create → 드래프트 저장/새로고침 → 재개/리뷰 → 승인/생성 → pending/result → 토큰 → 매니저. 브로드캐스트 후 새로고침이 두 번 생성하지 않아야 함 |
| `graduation` | 졸업·수익 | 매니저 → final-fill 영수증 → pending/실패 마이그레이션 복구 → 같은 토큰 URL에 풀 발견 → 수익 청구 → 실제 영수증/활동 |
| `vesting-claim` | 베스팅 수령 | 포트폴리오/릴리스 목록 → 락 상세 → 자격 청구 → 영수증 → 잔여/해제 갱신. 잘못된 수령자·0 청구도 테스트 |
| `liquidity-exit` | 포지션 관리·종료 | 유동성 목록 → 정확한 포지션 → 지원되는 add/remove/claim/close → 영수증 → 포트폴리오 갱신 |
| `earn-exit` | 참여·종료 | Earn → 활성 프로그램 → 자격/예치 → pending/cancel/withdraw/refund/claim → 영수증. 미지원 모듈은 구체적 미비 역량 설명 |
| `operator-support` | 운영·복구 | 권한 운영자 → config/capabilities/data-health/reconciliation → 해당 런치/영수증 → 지원/신고 상태. 비권한 직접 링크·서버 변경 거부 |
| `preferences-help` | 설정·도움말 | 설정 → 언어/거래 기본값 변경 → 오래된 리뷰 무효화 후 토큰 복귀. Help/Terms/Privacy는 지갑 없이 접근 |
| `terminal-discovery` | 수명주기 스캔 | Terminal → New/Near graduation/Graduated 열 → 정확한 토큰 → 보존된 터미널 복귀. 중복 토큰·창작 마이그레이션 상태 금지 |
| `rewards` | 설정된 리워드 검토 | Points/rewards → 규칙 → 본인 자격/이력 또는 명시적 not-configured. 보상 창작·비공개 계정 데이터 노출 금지 |

**조건부 기능**(승인·데이터 없으면 숨기거나 사유 표시): 알림·동기화 워치리스트(인증 스토리지+알림 전달 설정 필요), 리더보드·P&L·홀더 분석(인덱싱 데이터·방법론·기간 필요), 지정가·추천·라이브스트림·법정화폐 램프·브리지(별도 모듈, 핵심 SDK로 켜지지 않음).

`screens.json`은 같은 27개 라우트에 대해 `pageBlueprints` 27개, `acceptanceCases` 19개, `fixtureScenarios` 7개, `buildOrder` 6단계를 추가로 정의한다.

**buildOrder 6단계**
1. 라우트/컨트롤/상태 원장과 디자인 토큰, 공유 셸·검색·지갑/메뉴·리뷰·영수증·공지 컴포넌트
2. 디스커버리·터미널·서로 다른 상세 2개를 픽스처로 완성하고 실제 브라우저에서 레이아웃 확인
3. create/edit/review/result + 크리에이터 관리, 저장/재개·제출 작업 복구 테스트
4. portfolio/profile/activity, revenue, vesting 목록/상세/설정/청구 (채워진 계정 시나리오 포함)
5. liquidity/프로그램 포지션·종료 흐름, 설정된 리워드, settings/help/policies, operator 워크스페이스, 27개 라우트 ID 전부 대조
6. 같은 컴포넌트로 검증된 라이브 읽기·자격 있는 쓰기 연결, 픽스처/라이브 경계 유지, 시각/인터랙션 게이트 실행

---

## 5. 졸업 정책 (`launchpad-graduation.json`)

`reviewedAt: 2026-11-17`. `status`: "User-approved recommended target for generated policy proposals; not an existing on-chain Config or mainnet release".

**기본 프로필 `standard-6-5-weth`**
- 라벨: **Standard target — 6.5 WETH**
- quote: WETH, 18 decimals
- `migrationQuoteThresholdRaw`: **`6500000000000000000`**
- 지표: **net quote reserve on the curve** — 시가총액·누적 거래량·네이티브 ETH 잔고·거래 수수료 포함 사용자 지출·마이그레이션 수수료 차감 후 최종 풀 예치 quote와 다르다
- `registeredConfigId`: **null** (승인된 Config ID 없음)

**승인 범위**: 사용자는 6.5 WETH를 권장 기본 졸업 목표로 승인했다. 이 승인은 Config ID, 수령자, 수수료 분배, 공급 할당, LP 락 비율, 메인넷 배포를 선택하지 않는다.

**차단된 Config (`blockedConfigs`)**
- chainId **91342**
- registry **`0x6d043014972b87406C4757a5f2d655A24e0b0aF9`**
- configId **`6`**
- configHash **`0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667`**
- status `blocked-for-new-launches`
- 사유: 전체 곡선이 파생 졸업 base를 예약하지 않고 total supply를 매도하며, zero-threshold 공급 검증이 nonzero destination 요구를 놓친다
- 증거: block **41665456**, curve **`0x5DBf2731BF5F62Db8fF01f71c1cec87A6D49384`**
- Registry가 enabled로 보고해도 신규 런치에 사용 금지. **#10으로 조용히 대체 금지**(과거 테스트넷 성공은 다른 소유자 정책·6.5 WETH 목표를 자격화하지 않음). #4/#5를 quick-graduation 기본값으로 하드코딩 금지

**요구사항 7개 요지**
1. 실제 planner/Create 경로와 저장 드래프트/가져오기 재검증에서 위 #6 신원을 차단하고 운영자 설정 액션 표시
2. 6.5 WETH를 기본 정책 제안으로 제공하되 테스트 Config를 채택하지 않음. 정확한 raw 값, bigint 산술
3. 온체인에서 발견한 Config는 자동 승인 아님. chain+registry+configId+configHash+quote identity/decimals+실제 임계값 일치 확인. 일치하는 검토 Config가 없으면 새 일관 정책 제안 + 실제 운영자 서명 필요. 정책 없으면 라이브 Create 불가, DEMO는 사용 가능
4. 곡선·마이그레이션 예산 동시 조정: total supply/decimals, sale/locked/migration 할당, 시작·종료 가격, 곡선 구간·전체 quote 용량, 마이그레이션 수수료·net quote, 목적지 모델/레인지/유동성, base 예산·반올림. 불변식:
   - `totalSupply >= worstCaseCurveBaseSold + grossMigrationBaseRequired + lockedBaseTotal`
   - 마이그레이션 후 수수료 차감 quote `>= grossMigrationQuoteRequired`
   - 마이그레이션 시 `baseReserve >= grossMigrationBaseRequired + lockedBaseTotal`
5. 실제 진행률 표시: nonzero `migrationQuoteThreshold`면 `quoteReserve`를 그 임계값과 비교, "current / 6.5 WETH / remaining"은 그 곡선의 실제 목표일 때만. WETH는 WETH로 표시(네이티브 ETH 래핑은 별도 단계). V4에서 **status 2 = ready, 3 = migrated**, `status >= 2`를 Graduated로 집계 금지. 100% 진행 ≠ 완료 풀. Graduate 전 base/quote 예산·어댑터·기존 영수증 프리플라이트, 재고 부족 시 반복 지갑 요청 없이 incident/setup 상태
6. 테스트/프로덕션 자격 분리: 소형 quick preset은 명시적 테스트 프로필에만, GIWA Sepolia 기본은 6.5 WETH라도 테스트넷. 다른 quote/decimals는 별도 프로필. USD 환율로 불변 목표 재작성 금지
7. `docs/graduation-policy-coverage.json` 제출: 기본 프로필, 승인 vs 제안 Config 신원, 정확한 raw 목표, 공급/곡선/예산 조정, 관측 테스트, 라이브 블로커

---

## 6. 스토리지 스펙 (`launchpad-storage.json`)

`selectionPolicy`: 자격 없는 DEMO 리뷰에는 **durable local** 스토리지. 소유자가 이미 호환 서비스를 골랐으면 재사용, 없으면 **Cloudinary**를 이미지 기본으로 안내하고 **Supabase Storage / Pinata public IPFS**를 대안으로. 운영자가 한 번 연결하면 일반 크리에이터는 파일 선택/드롭만 하고 제공자 계정·API 키가 필요 없다. **제공자 로고 선택기나 이미지 URL 입력란만으로 대체 금지.**

| provider | 역할 | 이미지 | 메타데이터(JSON) |
| --- | --- | --- | --- |
| `local` | 로컬 DEMO 기본, 외부 계정 없음 | 프로젝트 소유 영속 파일, 로컬 앱이 서빙 | 영속 로컬 JSON/DB, 안정적 로컬 프리뷰 라우트. localhost/blob URL은 라이브 메타데이터가 될 수 없음 |
| `cloudinary` | 호환 서비스 미선택 시 권장 이미지 서비스 | 인증된 서버 경유 업로드 또는 서버 제어 파라미터의 서명 브라우저 업로드, 버전된 공개 HTTPS URL | 불변 JSON을 영속 백엔드에 저장하고 안정적 공개 JSON 엔드포인트로 서빙. 이미지 업로드가 메타데이터 게시를 뜻하지 않음 |
| `supabase` | Supabase 사용 중이거나 대안 선택 시 | 공개 읽기 버킷의 프로젝트 범위 객체 경로, 쓰기 제한 + RLS | 별도 불변 공개 JSON 객체 또는 영속 공개 JSON 엔드포인트. service-role/secret 키를 브라우저에 두지 않음 |
| `pinata` | 콘텐츠 주소 기반 저장 선택 시 | 공개 IPFS에 이미지 바이트 pin, CID·파일 ID·게이트웨이 해석 보존 | 토큰 JSON 별도 pin, image는 검증된 이미지 CID, metadata URI는 JSON CID. JWT는 서버 측 |

**요구사항 8개**: `creator-upload`(파일 선택·드래그드롭·모바일 픽커·썸네일·교체/삭제·제약·진행률·취소/재시도, URL은 고급 대안일 뿐), `operator-onboarding`(인증된 Media and storage 패널, Local demo/Not connected/Checking/Ready/Quota reached/Error, Test connection), `adapter`(`prepareUpload`/`verifyUpload`/`persistMetadata`/`resolvePublicUri` 타입 역량, provider·scope·asset ID/CID·MIME·bytes·digest·URI·검증 결과 기록), `upload-controls`(MIME/바이트/치수 제한, 실제 바이트 검사, HTML/SVG 거부, 서버 인증·rate limit, 시크릿 노출 방지), `metadata-publication`(이미지 업로드 → 토큰 JSON 영속 → 둘 다 익명 readback·content-type·신원 일치 확인 후 live Create 허용), `retention`(버전/고유 경로·CID, 제출된 자산 덮어쓰기/자동 삭제 금지), `local-to-deploy`(로컬 스택에서 영속성 증명, 최종 Deployment에서 서버 시크릿·버킷·CORS·공개 readback·쿼터·백업 점검), `evidence`(`docs/media-storage-coverage.json`).

**수용 케이스 6개**: DEMO에서 파일 선택·프리뷰/교체/삭제·재시작 후 드래프트 복원, 실제 운영자 연결·Test connection·실제 업로드/readback, 라이브 프로필에서 익명 fetch 신원 일치 전 서명 차단, 제공자 장애·쿼터·취소·중복 클릭 복구(중복 자산·금융 전송 없음), 서버 권한·번들/로그·교차 사용자 경로·배포 시크릿 점검, 런치 해시 후 참조 이미지/JSON 보존.

---

## 7. 차트 계약 (`launchpad-charts.json`)

- `requestedEngine`: **`tradingview-advanced-charts`**
- Advanced 접근/자산이 없을 때: **`tradingview-lightweight-charts`** 프리뷰, 상태 라벨 **`SETUP_REQUIRED_ADVANCED_CHARTS_ACCESS`**, 같은 데이터 어댑터 사용, attribution/TradingView 링크 유지. Lightweight는 별도 제품이며 Advanced 통과 증거가 아니다
- TradingView **hosted widget은 커스텀 OHLCV를 받을 수 없다** → **자체 데이터피드 필수**. 차트 라이브러리는 토큰 히스토리를 제공하지 않으며, TradingView 구독도 데이터 프로비저닝이 아니다
- 기본: 캔들 + 볼륨, 해상도 **1m/5m/15m/1h/4h/1D**, 크로스헤어 OHLC/시간/볼륨, 줌/팬/fit/reset/전체화면, 소스가 있을 때만 price/market-cap·quote/USD 선택
- 데이터셋 키에 chainId, token address, quote asset, venue/pool 또는 curve, metric, denomination, resolution 포함. 졸업 후에도 토큰 URL 유지, 곡선/풀 출처와 누락 히스토리 공개, 호환되지 않는 venue/가격/단위 무단 연결 금지
- Advanced Datafeed API 구현: `onReady`, `searchSymbols`, `resolveSymbol`, `getBars`, `subscribeBars`, `unsubscribeBars`
- 단위: Advanced Charts `bar.time`은 **UTC 밀리초**, Lightweight Charts 장중 타임스탬프는 **UTC 초**(어댑터 경계에서 변환), Advanced period range는 초, 일봉은 00:00 UTC 정렬
- React: 클라이언트 마운트 후에만 차트 생성, `ResizeObserver`, strict-mode 재마운트 포함 완전 정리, 360/390px에서 컨트롤 접근·페이지 스크롤 트랩 없음, 텍스트 OHLC 요약/표 제공
- 산출물: `docs/chart-coverage.json` (엔진/버전, 접근/attribution 상태, 소스·심볼 신원, 인터벌/모드, 기대/관측, 스크린샷·콘솔 결과)
- 요구사항 8개, 수용 케이스 7개. "라인 목업이나 Lightweight 프리뷰 스크린샷은 Advanced 통과가 아니다"

---

## 8. 기능 인벤토리 (`launchpad-capabilities.json`)

`sdk: 0.3.9`, `math: 0.3.0`, `chainId: 91342`, `generation: auto-route`, `sourceCommit: 0f3a73158fa5d86ed9f24ae1b2320e351e0e91e6`, `manifestSha256: 53a7c8301bb4277b46fc9e68f8aed53ce25a07cf3450b1555be7eb3bc9edc409`, **`commandCount: 203`**, 모듈 **21개**, `status`: "Source inventory; live deployment and role qualification required".

| group | title | route | role | commands |
| --- | --- | --- | --- | ---: |
| quickstart | Connection and launch lifecycle | `/create`, `/launch/[chainId]/[token]` | 읽기 anyone, 쓰기 연결된 creator/trader | 5 |
| launch | Launch policy, creation and graduation | `/operator`, `/create`, `/creator` | Config 소유자·크리에이터·파트너·허용 마이그레이션 호출자 | 24 |
| vesting | Verified launch and standalone vesting | `/vesting`, `/create` | create는 펀딩 지갑, claim은 실제 수령자 | 5 |
| token-lock | Legacy token-lock claim reference | `/vesting` | 락 권한 호출자 (신규는 `token-lock:claim-verified`) | 1 |
| fees | FeeVault delegation and batch claims | `/revenue`, `/operator` | 수수료 소유자/명시 위임자 | 5 |
| dfs | Team revenue distribution | `/revenue`, `/operator` | 분배 소유자·수혜자 | 11 |
| revenue | Referral and LP revenue inspection | `/revenue` | 소스별 수수료/추천 수혜자 | 2 |
| arl | ARL trading and liquidity | `/liquidity`, `/portfolio`, `/launch/[chainId]/[token]` | 트레이더·포지션 소유자·허용 위임자 | 38 |
| almm | ALMM bins, positions and rewards | `/liquidity`, `/portfolio` | 트레이더·LP·리워드 권한자 | 25 |
| arl-v5 | ARL v5 position inspection | `/liquidity`, `/operator` | 읽기 전용 | 1 |
| vault | Vault and Genesis lifecycle | `/earn/vaults` | 예치자·에스크로 소유자·허용 처리자 | 14 |
| staking | Staking and cooldown withdrawals | `/earn/staking` | 스테이커·후보/권한자 | 10 |
| presale | Presale participation | `/earn/presales` | 참여자·에스크로 소유자 | 4 |
| merkle | Merkle distribution claims | `/earn/airdrop` | 자격 할당 수령자 | 2 |
| portable | Portable launch integrations | `/operator`, `/create` | 배포별 크리에이터·지불자·소스 청구자 | 7 |
| partner | External partner integration | `/operator`, `/revenue` | 실제 소스 컨트롤러·수혜자·허용 보유자 | 20 |
| stablecoin | Stablecoin liquidity operations | `/liquidity`, `/operator` | LP·자산 정책 권한자·수수료 위임자 | 22 |
| routing | Routing policy and quotes | `/launch/[chainId]/[token]`, `/operator` | 읽기 전용(실행은 별도 검증 경로) | 3 |
| integrations | External quote integration | `/launch/[chainId]/[token]` | 읽기 전용 통합 클라이언트 | 1 |
| venues | Venue quote mathematics | `/operator` | 읽기 전용 개발자/운영자 | 1 |
| agent | Contract agent integration | 파트너 소유 agent 백엔드 | 서명자 없으면 읽기 전용 | 2 |

각 명령 레코드에는 `command`, `sourceUrl`, `exampleUrl`, `markdownUrl`, `guideUrl`이 있다. `docs/feature-coverage.json`의 허용 상태값: `implemented-and-tested`, `implemented-not-live-verified`, `blocked-by-deployment`, `blocked-by-configuration`, `reference-only`.

---

## 9. 예제 매니페스트 (`examples/manifest.json`)

- 저장소: **`https://github.com/AmmoraLabs/ammora-examples`**, commit **`0f3a73158fa5d86ed9f24ae1b2320e351e0e91e6`**
- `sdk: 0.3.9`, `math: 0.3.0`, `actionCommandCount: 203`, `guideCount: 42`, **파일 373개**
- 파일 구성: root 24, `src/` 318, `extensions/` 13, `docs/` 8, `fixtures/` 7, `onboarding/` 2, `scripts/` 1
- 각 파일 항목: `sha256`(Docs 배포본), `upstreamSha256`(원 저장소), `url`(`/examples/source/...txt`)
- `adaptations` 5건: 영어 전용 가이드, action/typecheck 스크립트만 유지(비공개 감사 자료 없음), 빈 auto-route 환경·공개 README 추가, upstream 런타임 소스 불변(Docs 소유 keyless probe는 비격리 Config 명시 필요), 배포 검증 동반 파일 설명 보강
- `src/` 하위 22개 디렉터리(파일 수): `stablecoin` 49, `arl` 41, `launch` 41, `almm` 28, `partner` 27, `agent` 19, `dfs` 17, `vault` 14, `portable` 11, `fees` 10, `staking` 10, `vesting` 10, `shared` 9, `quickstart` 7, `routing` 6, `presale` 4, `venues` 4, `revenue` 3, `arl-v5` 2, `integrations` 2, `merkle` 2, `token-lock` 2
- `src/quickstart` 파일: `README.md`, `check-aggregation.ts`, `create-launch.ts`, `list-configs.ts`, `runtime-pins.giwa.json`, `safe-swap.ts`, `verify-deployment.ts`
- 주의(`build-launchpad.md`): **진입 파일 하나로는 불완전**하다. 각 명령의 진입 파일·재귀 의존성·JSON 템플릿·가이드를 따라가고, 배포 매니페스트 해시로 바이트를 검증한다. 프로토콜 모노레포의 오래된 `examples/package.json`으로 대체하지 않는다

---

## 10. 아키텍처·설정 계약 (`build-launchpad.md` §4)

- 서버 렌더링 공개 콘텐츠와 클라이언트 지갑 상호작용을 분리. 코드 구조: `app` routes, `components`, `lib/config`, `lib/deployment`, `lib/sdk-adapters`, `lib/amounts`, `lib/data`, `lib/transactions`, `features/<module>`
- 금융 모듈마다 좁은 타입 어댑터. 역량 검사·읽기·미리보기·제출·조정 인터페이스는 **애플리케이션 인터페이스**이며 SDK export라고 주장하지 않는다
- capability 레코드 필드: module, chain, generation, registry/factory/core 주소, 런타임 검증 결과, 역할 요건, 지원 오퍼레이션, 소스 리비전, 확인 블록/시각, 구체적 unavailable 사유. "주소가 0이 아님"은 역량 증명이 아니고, "npm에 ABI가 있음"으로 쓰기를 켜지 않는다
- 공개 설정: 앱 이름/URL, 모드, chain ID, generation, 브라우저 RPC, 지원 quote 자산, 검토된 Config ID, 모듈 스위치. 서버 전용 설정: 자격 있는 RPC/API, 자격증명, DB, 업로드/스토리지 자격증명. 시작 시 검증, 누락 시 실행 가능한 setup 상태
- **비밀키·니모닉·admin API 시크릿·유료 제공자 시크릿은 브라우저 번들, `NEXT_PUBLIC` 변수, 로그, 소스 관리에 들어갈 수 없다**
- Config 신원은 **chain + registry + configId + configHash**로 영속. 풀/포지션은 실제 model/manager/factory와 함께 영속(NFT tokenId 단독은 전역 유일하지 않음)
- 필수 산출물: `.env.example`, 검증된 설정 샘플, `README.md`, `SETUP_REQUIRED.md`, `docs/architecture.md`, `docs/source-lock.json`, `docs/feature-coverage.json`, `docs/page-coverage.json`, `docs/release-readiness.md`. README 명령은 커밋된 lockfile로 깨끗한 디렉터리에서 동작해야 한다
- 화면 관련 산출물: `docs/ui-plan.json`, `docs/screen-coverage.json`, `docs/ux-review.json`, `docs/chart-coverage.json`, `docs/media-storage-coverage.json`, `docs/graduation-policy-coverage.json`, `docs/wallet-coverage.json`, `docs/local-stack-coverage.json`

**강조되는 구현 원칙**
- 로컬 스택(프론트+API+DB+스토리지+워커)을 `npm run start:local` 하나로 기동·검증하고 실제 URL을 열어 클릭 가능한 링크 제공. `npm ci`/`npm run dev`를 사용자에게 숙제로 넘기지 않는다
- 최종 Deploy는 로컬 리뷰 후 인증된 운영자의 명시적 액션. 로컬 기동 중 원격 리소스 프로비저닝 금지
- 트랜잭션 상태 머신: disconnected / wrong-network / loading / unsupported / blocked / preview-ready / awaiting-signature / submitted / confirming / reconciling / verified / reverted / rejected / unknown. 지갑·체인별 쓰기 직렬화, 제출 전 저널, 해시 즉시 저장, 재로드 시 재전송 대신 영수증 조정
- 금액은 JSON/DB 경계에서 decimal string, 계산은 `bigint`(`parseUnits`), 토큰 수량에 부동소수 `Number` 금지
- 지갑: EIP-6963 탐색 + EIP-1193 폴백, 사용자 액션 후에만 계정 요청, `accountsChanged`/`chainChanged`/disconnect 처리, GIWA Sepolia 91342 전환 액션, WalletConnect는 운영자 project ID 필요
- 접근성/레이아웃: UI 폰트 1종 + 주소/코드용 monospace 1종, 360px 모바일·태블릿·데스크톱 무가로 스크롤, 키보드 내비게이션·포커스·라벨·명암·reduced-motion·스켈레톤

---

## 11. 권한 경계 (`permissions.md`)

- **지원·활성화된 경로의 사용과 유효한 Config 생성에는 팀별 아모라 승인이 필요 없다.** 다만 지갑 서명, ERC20 allowance, 실제 권리 보유자 동의, 선택 배포의 온체인 검사는 그대로 필요하다
- `reviewHash`/승인 Config/예산/세션 정책은 **파트너 자신의 애플리케이션·운영자** 로컬 수용이며 계약 권한을 덮어쓰지 않는다
- 신규 구현·미지원 역량, 제한된 자산/집계 정책, 기존 외부 모듈 권리 변경, 긴급 복구는 별도 검토·권한이 필요하다. ABI 일치는 불충분
- 일반 풀 지원은 집계 토큰 승인이 아니다. auto-route LaunchFactory는 quote 자산의 풀·집계 정책을 모두 확인한다
- 검증 기록(문서 기준): 파트너 주소 GIWA 워크스루에서 공개 SDK 0.3.9로 **28건 canonical tx, 신규 거버넌스 tx 0건, 트레이드 2건, 20:48:32 지급 6건, 타입 거부 5건, 정리** 수행. 이는 단일 통제 서명자로 파트너 역할을 시뮬레이션한 것이며 독립 커스터디·실제 발행사 인증이 아니다

---

## 12. 이번 수집으로 확인되지 않은 것 (원문도 "미검증"으로 표시)

- 위 문서는 **문서 스냅샷**이다. 실제 GIWA Sepolia 배포·컨트랙트 런타임·역할 자격은 별도 검증이 필요하다(`status` 필드가 이를 명시)
- TradingView **Advanced Charts 라이선스 자산 없음** → 현재 구현 가능 단계는 Lightweight Charts 프리뷰 + 커스텀 데이터피드
- 실제 Config 등록, 수령자 주소, 수수료 분배, 공급 할당, LP 락 비율, 스토리지 제공자 계정은 **아직 결정·연결되지 않음**(`registeredConfigId: null`)
- 27개 페이지·12개 여정·203개 명령은 "앱이 구현해야 할 요구/인벤토리"이며 SDK가 이미 제공하는 화면이 아니다
- 실제 지갑 트랜잭션, 유료 서비스, 배포는 소유자 동의·서명·비용 승인 경계 안에 있다
