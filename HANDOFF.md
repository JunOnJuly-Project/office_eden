# Office Eden HANDOFF

스키마: v2
현재 브랜치: `feature/simulation/ecology-dynamics`
최근 확인일: 2026-07-09

## 1. 프로젝트 개요

Office Eden은 업무 화면 한쪽에 켜두는 미니멀 자율 생태계 시뮬레이션입니다. Deep Ecology 단계에서는 종족 성격, Lead Node, 돌연변이, trait 융화/오염, 영토 claim/contest, raid/alliance/absorption 상호작용을 구현했습니다. Ecology Pressure 단계에서는 15x15 sector, 대기근, territory war, resource convergence, 과밀 통제 모델로 node population이 100~420 사이에서 크게 흔들리도록 확장했습니다.

현재 Ecology Dynamics 단계에서는 sector를 32x20으로 더 세분화하고, spatial index로 집계 비용을 낮췄습니다. Lead Node는 살아 있는 동안 유지되며 node 자연사는 제거되었습니다. node spawn은 인접한 같은 Cluster 두 Node 사이의 pair spawn과 쿨타임으로 제한됩니다. dominant Cluster를 흔드는 defection wave, movement smoothing, 선호 resource/home territory 이동 성향, 누적 claim pressure 기반의 세분화된 영토 점령 로직이 추가되었습니다.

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
- 현재 검증 환경에서는 `cargo`가 없어 `npm run tauri:dev`가 `program not found`로 실패했습니다.
- 브라우저 검증은 `http://127.0.0.1:5173/`에서 완료했습니다.
- LocalStorage snapshot은 `schemaVersion: 4`, Deep Ecology 필드, 32x20 sector, `ecology.lastDefectionTick`, node `lastSpawnTick`, territory `claimPressure`와 `occupationStyle`을 만족하지 않으면 무시하고 새 월드를 생성합니다.
- 세션 시작 규칙의 `git -C ~/.Codex pull --ff-only`는 `~/.Codex`가 git 저장소가 아니라 실패했습니다.

## 3. 현재 진행 상태

완료:
- Vite + React + TypeScript 기반 Office Eden MVP
- Canvas Pixel Field, Dashboard Mode, Mini Widget Mode
- `SpeciesProfile` 8종: Blue, Olive, Amber, Violet, Rose, Teal, Slate, Khaki
- Cluster별 `speciesId`, `traitStates`, `leadNodeId`, `variantLineages`, `relations`, `speciesMomentum`, `territoryIds`
- Lead Score 기반 Lead Node 선정, 살아 있는 Lead Node 유지, 승계 이벤트
- node 나이 기반 자연사 제거
- variant Lead의 assimilation wave
- Trait XP, level, stability, source, lineage, contamination, dormant 모델
- spontaneous/resource/sector/leader/absorption/alliance/crisis 돌연변이 분기
- `WorldState.territories`, Sector territory 연결, territory claim/develop/contest
- Resource signal radius, nutrition, volatility risk, affinity tags
- scoring 기반 resource target 선택과 raid/alliance/absorption 상호작용
- Cluster Signals UI와 영토 tint
- Tauri v2 기본 위젯 창 설정
- 32x20 sector grid, node/resource spatial index, schema version 4
- EcologyState: famine, war, resource concentration, defection cooldown
- 과밀/고압력 기반 대기근과 100~200대 population collapse
- territory war와 resource convergence 이벤트
- Lead Node/variant Lead Node 시각 크기 강화
- 인접 pair spawn과 부모 쿨타임
- dominant Cluster의 일부 node를 약한 Cluster로 이동시키는 defection wave
- 먹이 추적 vibration 완화
- 선호 resource와 home territory proximity 중심 이동
- 누적 claim pressure, 종족별 occupation style, defense score 기반 영토 점령

검증 완료:
- `npm test -- --run`: 7 files, 27 tests passed
- `npm run build`: 통과
- `npm run lint`: 통과
- `git diff --check`: 통과
- 인앱 브라우저: canvas 1개 렌더링, Cluster Signals 표시, reset 후 9초 시점 node 160, clusters 8, pressure 4%, console error 0개

블로커:
- 로컬 환경에 Rust/Cargo가 없어 Tauri 데스크톱 창 실행은 미검증입니다.

다음 작업 후보:
- Rust/Cargo 설치 후 `npm run tauri:dev`로 실제 데스크톱 위젯 창 확인
- always-on-top, tray, frameless 창 옵션 추가
- IndexedDB 저장소 이전
- 대기근/전쟁/먹이 집중/변절 상태를 별도 HUD badge로 표시
- 영토 구조물별 시각 효과와 이벤트 필터 추가
- 종족 split/merge와 lineage viewer 추가
- resource 색과 종족 선호를 UI legend로 표시

## 4. 방법론과 강제 규칙

- 응답, 문서, 커밋 메시지는 한국어로 작성합니다.
- TypeScript 타입과 API 이름은 영어를 유지합니다.
- 시뮬레이션 로직과 UI는 분리하고 Vitest로 검증합니다.
- 브랜치 전략은 GitHub Flow를 따릅니다.
- 커밋 시 `HANDOFF.md`, `README.md`, `CHANGELOG.md`, `docs/plans/`를 함께 갱신합니다.

## 5. 공개 체크리스트

- [x] `git status --porcelain` 확인
- [x] 현재 브랜치가 `feature/simulation/ecology-dynamics`인지 확인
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
- Ecology Dynamics 계획: `docs/plans/office-eden-ecology-dynamics-plan.md`
