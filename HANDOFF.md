# Office Eden HANDOFF

스키마: v2
현재 브랜치: `feature/simulation/ecology-pressure`
최근 확인일: 2026-07-09

## 1. 프로젝트 개요

Office Eden은 업무 화면 한쪽에 켜둘 수 있는 미니멀 자율 생태계 시뮬레이션입니다. Deep Ecology 단계에서는 종족 성격, Lead Node, 돌연변이, trait 융화/오염, 영토 claim/contest, raid/alliance/absorption 상호작용을 표현합니다. Ecology Pressure 단계에서는 15x15 sector, 대기근, territory war, resource convergence, 과밀 억제 모델로 node population이 100~420 사이에서 더 크게 흔들리도록 확장했습니다.

## 2. 다른 PC에서 이어받기

필수 도구:
- Node.js 24+
- npm 11+
- Git
- Tauri 실행 시 Rust/Cargo

설치와 실행:
```bash
npm install
npm run dev
```

검증:
```bash
npm test -- --run
npm run build
npm run lint
```

Tauri:
```bash
npm run tauri:dev
npm run tauri:build
```

주의:
- 현재 세션에서는 `cargo`가 없어 `npm run tauri:dev`가 `program not found`로 실패했습니다.
- 브라우저 검증은 `http://127.0.0.1:5173/`에서 완료했습니다.
- LocalStorage snapshot은 `schemaVersion: 3`, Deep Ecology 필드, 15x15 sector, `ecology` 상태를 만족하지 않으면 무시하고 새 월드를 생성합니다.

## 3. 현재 진행 상태

완료:
- Vite + React + TypeScript 기반 Office Eden MVP
- Canvas Pixel Field, Dashboard Mode, Mini Widget Mode
- `SpeciesProfile` 8종: Blue, Olive, Amber, Violet, Rose, Teal, Slate, Khaki
- Cluster별 `speciesId`, `traitStates`, `leadNodeId`, `variantLineages`, `relations`, `speciesMomentum`, `territoryIds`
- Lead Score 기반 Lead Node 선출과 승계 이벤트
- variant Lead의 assimilation wave
- Trait XP, level, stability, source, lineage, contamination, dormant 모델
- spontaneous/resource/sector/leader/absorption/alliance/crisis 돌연변이 분기
- `WorldState.territories`, Sector territory 연결, territory claim/develop/contest
- Resource signal radius, nutrition, volatility risk, affinity tags
- scoring 기반 resource target 선택과 raid/alliance/absorption 상호작용
- Cluster Signals UI와 영토 tint
- Tauri v2 기본 위젯 창 설정
- 15x15 sector grid와 schema version 3
- EcologyState: famine, war, resource concentration duration
- 과밀/고압력 기반 대기근과 100~200대 population collapse
- territory war와 resource convergence 이벤트
- Lead Node/variant Lead Node 시각 크기 강화
- 작은 sector에 맞춘 claim/contest/shift 기준과 로그 정제

검증 완료:
- `npm test -- --run`: 6 files, 20 tests passed
- `npm run build`: 통과
- `npm run lint`: 통과
- 인앱 브라우저: canvas 1개 렌더링, Cluster Signals 표시, reset 후 30초 지점 node 146 확인, console error 0개

블로커:
- 로컬 환경에 Rust/Cargo가 없어 Tauri 런타임 창 실행은 미검증
- 세션 시작 규칙의 `git -C ~/.Codex pull --ff-only`는 `~/.Codex`가 git 저장소가 아니어서 실패

다음 작업 후보:
- Rust/Cargo 설치 후 `npm run tauri:dev`로 실제 데스크톱 위젯 창 확인
- always-on-top, tray, frameless 창 옵션 추가
- IndexedDB 저장소 이전
- 대기근/전쟁/먹이 집중 상태를 별도 HUD badge로 표시
- 영토 구조물별 시각 효과와 이벤트 필터 추가
- 종족 split/merge와 lineage viewer 추가

## 4. 방법론 강제 규칙

- 응답, 문서, 커밋 메시지는 한국어로 작성합니다.
- TypeScript 도메인 용어와 API 이름은 영어를 유지합니다.
- 시뮬레이션 로직은 UI와 분리하고 Vitest로 검증합니다.
- 브랜치 전략은 GitHub Flow를 따릅니다.
- 커밋 전 `HANDOFF.md`, `README.md`, `CHANGELOG.md`, `docs/plans/`를 함께 갱신합니다.

## 5. 재개 체크리스트

- [x] `git status --porcelain` 확인
- [x] 현재 브랜치가 `feature/simulation/deep-ecology`인지 확인
- [x] `npm test -- --run` 실행
- [x] `npm run build` 실행
- [x] `npm run lint` 실행
- [x] `npm run dev`로 브라우저 화면 확인
- [ ] Rust/Cargo 설치 후 `npm run tauri:dev` 확인

## 6. 참고 자료

- 원본 기획: `C:/Users/NOAATS/Downloads/office_eden_project_design.md`
- MVP 계획: `docs/plans/office-eden-mvp-plan.md`
- Deep Ecology 계획: `docs/plans/office-eden-deep-ecology-plan.md`
- Ecology Pressure 계획: `docs/plans/office-eden-ecology-pressure-plan.md`
