# Office Eden Ecology Dynamics 계획

## Summary

이번 단계의 목표는 Deep Ecology와 Ecology Pressure 위에 더 오래 흔들리는 생태계 동역학을 올리는 것입니다. 사용자가 지적한 “항상 비슷한 node 수”, “우두머리 소실”, “단독 복제”, “한 색 독점”, “먹이 추적 vibration”, “뚝딱 점령” 문제를 직접 다루고, 세분화된 sector에서도 성능을 유지하도록 spatial index를 추가했습니다.

## Implementation Changes

- Sector:
  - grid를 32x20, 총 640개 micro sector로 확장했습니다.
  - `indexNodesBySector`, `indexResourcesBySector`, `sectorForPoint`를 추가해 sector별 집계를 한 번의 순회로 처리합니다.
- Lead Node:
  - 현재 Lead Node가 살아 있으면 더 강한 node가 나타나도 즉시 교체하지 않습니다.
  - Lead Node는 사망 시에만 승계됩니다.
  - node의 age 기반 자연사를 제거해 우두머리와 오래된 node가 단순 시간 경과로 사라지지 않도록 했습니다.
- Spawn:
  - 단독 복제를 제거하고, 인접한 같은 Cluster 두 Node 사이에서만 child가 생성됩니다.
  - 두 부모는 spawn cooldown과 energy cost를 공유합니다.
  - child는 두 parent id를 기록하며 midpoint 근처에서 등장합니다.
- Defection:
  - dominant Cluster가 일정 수준 이상 지배하거나 active Cluster가 줄면 defection wave가 발생할 수 있습니다.
  - defection wave는 일부 non-lead node를 약한 Cluster로 이동시켜 한 색 독점을 완화합니다.
- Movement:
  - preferred resource affinity와 primary food bonus를 강화했습니다.
  - own territory와 가까운 resource, home territory center 방향을 이동 점수에 반영했습니다.
  - 이전 velocity와 새 desired vector를 섞고, 목표 근처에서 감속해 vibration을 줄였습니다.
- Territory:
  - 점령은 즉시 전환이 아니라 `claimPressure` 누적으로 처리됩니다.
  - 종족별 충돌 성향, 사회 성향, resource 압력, Lead 체류, 방어 trait, territory structure가 occupation gain과 defense score에 영향을 줍니다.
  - occupation style은 settlement, raid, siege, treaty, incursion, assimilation으로 분기됩니다.
  - shift cooldown을 두어 영토가 너무 빠르게 뒤집히지 않게 했습니다.

## Interfaces

- 새 모듈:
  - `src/simulation/spatial.ts`
- 주요 변경 타입:
  - `SimulationNode.lastSpawnTick`
  - `Territory.claimPressure`
  - `Territory.occupationStyle`
  - `Territory.lastShiftTick`
  - `EcologyState.lastDefectionTick`
  - `OccupationStyle`
  - `EventType: defection-wave`
- 주요 상수:
  - `SECTOR_COLUMNS = 32`
  - `SECTOR_ROWS = 20`
  - `PAIR_SPAWN_RADIUS = 14`
  - `PAIR_SPAWN_COOLDOWN_TICKS = 160`
  - `DEFECTION_COOLDOWN_TICKS = 520`
  - `STORAGE_SCHEMA_VERSION = 4`

## Test Plan

- Lead Node:
  - 살아 있는 기존 Lead Node가 더 강한 node 등장에도 유지되는지 검증합니다.
  - age가 lifespan을 넘어도 자연사하지 않는지 검증합니다.
- Spawn:
  - 인접한 같은 Cluster pair에서 child가 생성되고 부모 cooldown이 기록되는지 검증합니다.
- Defection:
  - dominant Cluster의 non-lead node 일부가 약한 Cluster로 이동하고 Lead Node는 유지되는지 검증합니다.
- Territory:
  - contested territory가 즉시 전환되지 않고 claim pressure를 누적하는지 검증합니다.
- Movement:
  - own territory 근처 resource가 enemy territory resource보다 높은 점수를 받는지 검증합니다.
- Regression:
  - `npm test -- --run`
  - `npm run build`
  - `npm run lint`
  - `git diff --check`
  - 인앱 브라우저 reset 후 canvas, Cluster Signals, node count, console error 확인

## Verification

- `npm test -- --run`: 7 files, 27 tests passed
- `npm run build`: 통과
- `npm run lint`: 통과
- `git diff --check`: 통과
- 인앱 브라우저: reset 후 9초 시점 canvas 1개, Cluster Signals 표시, nodes 160, clusters 8, pressure 4%, console error 0개

## Assumptions

- sector를 세분화하면 표시와 집계 비용은 증가하지만, spatial index로 매 tick 반복 비용을 낮춰 32x20까지 확장하는 것으로 결정했습니다.
- node는 전투, 흡수, 대기근, 에너지 고갈 등 상태 기반 원인으로는 사라질 수 있지만 단순 age만으로는 죽지 않습니다.
- Lead Node는 “살아 있는 동안 유지”를 기본 규칙으로 삼고, 특수한 찬탈 이벤트는 이후 별도 기능으로 분리합니다.
- 선호하는 색의 먹이는 현재 resource type/color와 `SpeciesProfile.resourceAffinity`의 조합으로 표현합니다.
