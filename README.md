# Office Eden

Office Eden은 업무 화면 한쪽에 켜두는 미니멀 자율 생태계 시뮬레이션입니다. 작은 Node들이 Resource를 찾고, 번식하고, 약탈하거나 동맹을 맺고, 영토를 차지하면서 Cluster 단위의 성격과 역사를 만들어 갑니다.

현재 버전은 Deep Ecology, Ecology Pressure, Ecology Dynamics, Performance Guardians, Resource Budget, Wall Avoidance, Autonomous Chronicle, Territory Expansion, Wild Ecology, Creature Behavior 단계가 적용되어 있습니다. 8개 종족은 서로 다른 먹이 선호, 이동 성향, 사회성, 충돌 성향, 돌연변이 성향을 가지며 Lead Node, 돌연변이, trait 융화/오염, 영토 claim/contest, 확장 전선, 대기근, 전쟁, resource pocket, 변절 wave, 기후 변화, 종족 기억, 돌발 야생 사건, node별 욕구와 역할, 냄새길, 파벌, 의식이 시뮬레이션에 반영됩니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://127.0.0.1:5173/`을 엽니다. 화면의 `Mini` 버튼으로 작은 위젯 모드처럼 볼 수 있습니다.

## Tauri 위젯

Tauri 데스크톱 창은 기본 `320x520` 크기의 작은 위젯 앱으로 설정되어 있습니다.

```bash
npm run tauri:dev
npm run tauri:build
```

Tauri 실행에는 Rust와 Cargo가 필요합니다. 현재 검증 환경에서는 `cargo`가 설치되어 있지 않아 실제 데스크톱 창 실행은 완료하지 못했습니다.

## 검증

```bash
npm test -- --run
npm run build
npm run lint
```

## 주요 기능

- Canvas 기반 Pixel Field와 영토 tint 표시
- Dashboard Mode와 Mini Widget Mode
- 8개 `SpeciesProfile`: Blue, Olive, Amber, Violet, Rose, Teal, Slate, Khaki
- 32x20 micro sector grid와 spatial index 기반 sector/resource/node 집계
- resource budget cap 180개와 schema version 9 기반 creature behavior snapshot 리셋
- Resource Garden, surge, convergence, allocate resource가 모두 공통 resource budget을 통과
- 낮아진 resource target과 batch size로 canvas/resource scan 부담 완화
- movement, resource consume, pair spawn, interaction의 주변 sector 후보 기반 최적화
- Canvas grid path 렌더링, 크기 변경 시에만 해상도 동기화, 중복 node 필터링 제거
- LocalStorage snapshot 저장 간격 완화로 짧은 frame hitch 감소
- 가장자리 wall avoidance와 bounce 보정으로 node가 화면 경계에 붙어 멈추는 현상 완화
- 먹이 목표가 없을 때도 guard post, Lead influence, wall avoidance가 이동 벡터에 반영
- 자동 계절/기후가 resource target, energy drain, mutation pressure에 반영
- World Chronicle UI가 Climate, Leader Spotlight, Species Memory, Chronicle Timeline을 자동 표시
- 특정 종족이 frontier sector로 나아가는 territory expansion campaign 이벤트
- expansion front 중 일부 node와 Lead Node가 대상 섹터로 이동하고 claim pressure를 누적
- wild migration, schism, anomaly bloom, resource mutation, leader frenzy 돌발 사건
- wild event 중 node 이동, cluster 분열, resource 변질, variant 생성, Lead Node 광신 강화
- node별 DriveState: hunger, fear, belonging, curiosity, dominance, rest, spawn, revenge, wanderlust
- node별 RoleState: forager, guard, scout, follower, raider, challenger, elder, exile, carrier, strange
- cluster별 MemoryMap: 선호 sector, 공포 sector, 원한 cluster, sanctuary 기억
- food/fear/war/home/ritual scent trail이 movement와 resource scoring에 반영
- bond, faction, ritual site, internal feud가 자동 생성되고 Chronicle에 반영
- Cluster별 Lead Node 유지, 승계 기록, variant Lead 동화 파동
- Lead Node 자연사 제거와 생존 보정
- 인접한 같은 Cluster 두 Node 사이의 쿨타임 기반 pair spawn
- dominant Cluster를 흔드는 defection wave 이벤트
- node별 안정적인 territory guard post 배정과 영지 방어 이동 성향
- 선호 먹이, signal radius, 영토 소유권, Lead influence, home territory를 반영한 movement scoring
- Raid, alliance, absorption이 trait, relation, node energy, 일부 node 흡수에 반영
- Recovery Buffer, Nursery Field, Watchline, Archive Cache, Mutation Site 등 영토 구조물 효과
- LocalStorage snapshot/archive, schema version 9

## 문서

- 이어받기 문서: [HANDOFF.md](./HANDOFF.md)
- MVP 계획: [docs/plans/office-eden-mvp-plan.md](./docs/plans/office-eden-mvp-plan.md)
- Deep Ecology 계획: [docs/plans/office-eden-deep-ecology-plan.md](./docs/plans/office-eden-deep-ecology-plan.md)
- Ecology Pressure 계획: [docs/plans/office-eden-ecology-pressure-plan.md](./docs/plans/office-eden-ecology-pressure-plan.md)
- Ecology Dynamics 계획: [docs/plans/office-eden-ecology-dynamics-plan.md](./docs/plans/office-eden-ecology-dynamics-plan.md)
- Performance Guardians 계획: [docs/plans/office-eden-performance-guardians-plan.md](./docs/plans/office-eden-performance-guardians-plan.md)
- Resource Budget 계획: [docs/plans/office-eden-resource-budget-plan.md](./docs/plans/office-eden-resource-budget-plan.md)
- Wall Avoidance 계획: [docs/plans/office-eden-wall-avoidance-plan.md](./docs/plans/office-eden-wall-avoidance-plan.md)
- Autonomous Chronicle 계획: [docs/plans/office-eden-autonomous-chronicle-plan.md](./docs/plans/office-eden-autonomous-chronicle-plan.md)
- Territory Expansion 계획: [docs/plans/office-eden-territory-expansion-plan.md](./docs/plans/office-eden-territory-expansion-plan.md)
- Wild Ecology 계획: [docs/plans/office-eden-wild-ecology-plan.md](./docs/plans/office-eden-wild-ecology-plan.md)
- Creature Behavior 계획: [docs/plans/office-eden-creature-behavior-plan.md](./docs/plans/office-eden-creature-behavior-plan.md)
