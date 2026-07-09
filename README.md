# Office Eden

Office Eden은 업무 화면 한쪽에 켜둘 수 있는 미니멀 자율 생태계 시뮬레이션입니다. 작은 Node들이 Resource를 찾고, 복제하고, 사라지며 Cluster 단위의 습성과 기록을 남깁니다.

현재 버전은 Deep Ecology + Ecology Pressure 단계입니다. 8개 종족은 서로 다른 먹이 선호, 이동 성향, 사회성, 충돌 성향, 돌연변이 성향을 가지며 Lead Node, 돌연변이, trait 융화/오염, 영토 claim/contest, 대기근, 전쟁, resource pocket 이벤트가 시뮬레이션에 반영됩니다.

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

Tauri 실행에는 Rust와 Cargo가 필요합니다. 현재 세션에서는 `cargo`가 설치되어 있지 않아 `npm run tauri:dev` 런타임 확인은 완료하지 못했습니다.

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
- 15x15 세밀 sector grid와 작은 영토 claim/contest
- Cluster별 Lead Node 선출, 승계 기록, variant Lead 동화 파동
- Lead Node 시각 크기 강화
- Trait XP, level, stability, contamination, dormant 상태
- 돌연변이 lineage와 종족 일부 동화
- 영토 claim, 발전, resource garden, contested sector 이벤트
- 과밀/고압력 기반 대기근, territory war, resource convergence 이벤트
- 대기근 이후 node population이 100~200대까지 흔들릴 수 있는 pressure 모델
- 먹이 선호, signal radius, 영토 소유권, Lead influence를 반영한 resource scoring
- LocalStorage snapshot/archive, schema version 3

## 문서

- 이어받기 문서: [HANDOFF.md](./HANDOFF.md)
- MVP 계획: [docs/plans/office-eden-mvp-plan.md](./docs/plans/office-eden-mvp-plan.md)
- Deep Ecology 계획: [docs/plans/office-eden-deep-ecology-plan.md](./docs/plans/office-eden-deep-ecology-plan.md)
- Ecology Pressure 계획: [docs/plans/office-eden-ecology-pressure-plan.md](./docs/plans/office-eden-ecology-pressure-plan.md)
