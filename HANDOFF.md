# Office Eden HANDOFF

스키마: v2
현재 브랜치: `feature/simulation/ecology-performance-guardians`
최근 확인일: 2026-07-09

## 1. 프로젝트 개요

Office Eden은 업무 화면 한쪽에 켜두는 미니멀 자율 생태계 시뮬레이션입니다. Deep Ecology 단계에서는 종족 성격, Lead Node, 돌연변이, trait 융화/오염, 영토 claim/contest, raid/alliance/absorption 상호작용을 구현했습니다. Ecology Pressure 단계에서는 대기근, territory war, resource convergence, 과밀 통제 모델로 node population이 크게 흔들리도록 확장했습니다. Ecology Dynamics 단계에서는 32x20 sector, sticky Lead Node, pair spawn, defection wave, movement smoothing, 누적 claim pressure 기반 territory occupation을 추가했습니다.

현재 Performance Guardians 단계에서는 프레임드랍을 줄이기 위해 movement, consume, pair spawn, interaction의 전체 배열 순회를 주변 sector 후보 중심으로 바꿨습니다. Canvas는 640개 sector stroke 대신 grid path를 그리고, 캔버스 해상도는 크기 변경 시에만 동기화합니다. node는 각자 안정적인 territory guard post를 배정받아 먹이가 없거나 영토가 contested 상태일 때 자기 영지를 지키는 방향으로 움직입니다. raid/alliance/absorption은 trait뿐 아니라 relation, node energy, 일부 node 흡수에도 영향을 줍니다.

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
- 32x20 sector grid, node/resource spatial index, schema version 4
- movement, resource consume, pair spawn, interaction의 주변 sector 후보 기반 최적화
- Canvas grid path 렌더링과 크기 변경 시 해상도 동기화
- LocalStorage snapshot 저장 간격 완화
- 인접 pair spawn과 부모 쿨타임
- dominant Cluster의 일부 node를 약한 Cluster로 이동시키는 defection wave
- 먹이 추적 vibration 완화
- 선호 resource와 home territory proximity 중심 이동
- node별 territory guard post 배정과 contested territory 방어 성향
- Raid/alliance/absorption의 trait, relation, node energy, 일부 node 흡수 반영
- Recovery Buffer, Nursery Field, Watchline, Archive Cache, Exchange Zone, Mutation Site 구조물 효과
- 누적 claim pressure, 종족별 occupation style, defense score 기반 영토 점령
- Cluster Signals UI와 영토 tint
- Tauri v2 기본 위젯 창 설정

검증 완료:
- `npm test -- --run`: 8 files, 32 tests passed
- `npm run build`: 통과
- `npm run lint`: 통과
- `git diff --check`: 통과
- 인앱 브라우저: canvas 1개 렌더링, Cluster Signals 표시, 10초 주행 후 nodes 302, clusters 8, pressure 0%, stability 100%, console error 0개

블로커:
- 로컬 환경에 Rust/Cargo가 없어 Tauri 데스크톱 창 실행은 미검증입니다.
- 인앱 브라우저 자동화의 read-only 평가 환경에서 `requestAnimationFrame`과 긴 timer drift 측정은 타임아웃되어 직접 FPS 숫자는 확보하지 못했습니다.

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
- [x] 현재 브랜치가 `feature/simulation/ecology-performance-guardians`인지 확인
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
- Performance Guardians 계획: `docs/plans/office-eden-performance-guardians-plan.md`
