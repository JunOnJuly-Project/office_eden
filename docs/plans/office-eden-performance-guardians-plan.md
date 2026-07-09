# Office Eden Performance Guardians 계획

## Summary

이번 단계의 목표는 사용자가 체감한 프레임드랍과 node 몰림 현상을 줄이고, Deep Ecology 계획에서 얕게 구현되어 있던 상호작용/영토 구조물 효과를 더 실질적인 생태 규칙으로 끌어올리는 것입니다.

## Implementation Changes

- Performance:
  - `nearbySectors`를 추가해 위치 주변 sector 후보를 빠르게 조회합니다.
  - movement resource 선택은 전체 resource 정렬 대신 주변 sector 후보에서 최고 점수만 찾습니다.
  - social/crowd vector는 전체 node filter 대신 주변 sector node만 봅니다.
  - resource consume은 주변 sector resource 후보만 검사합니다.
  - pair spawn partner 검색은 전체 node scan 대신 주변 sector node index를 사용합니다.
  - interaction은 sector별 node index를 사용하고 tick당 outcome 수를 제한합니다.
  - LocalStorage snapshot 저장 간격을 `SNAPSHOT_SAVE_INTERVAL_TICKS = 120`으로 늘렸습니다.
- Canvas:
  - canvas width/height 재설정은 실제 크기 변경 때만 수행합니다.
  - 640개 sector `strokeRect`를 grid path line 렌더링으로 대체했습니다.
  - lead node와 일반 node를 한 번의 순회로 나눠 그립니다.
- Territory Guard:
  - Cluster가 소유한 territory마다 node가 안정적인 guard post를 배정받습니다.
  - 먹이가 없으면 guard post 방향이 wander보다 우선됩니다.
  - contested territory는 guard weight가 증가해 방어 성향이 강해집니다.
  - social cohesion과 Lead 추종 weight를 낮추고 separation weight를 높여 과도한 몰림을 줄였습니다.
- Interaction Deepening:
  - raid는 source node energy를 높이고 target node energy를 낮추며 relation pressure를 올립니다.
  - alliance는 참여 node를 회복시키고 relation trust와 pact를 강화합니다.
  - absorption은 일부 target node를 source cluster로 흡수할 수 있습니다.
  - trait이 없을 때 contamination이 발생하면 corrupted trait 흔적을 새로 남깁니다.
- Territory Structures:
  - Recovery Buffer는 owner node를 조금씩 회복시킵니다.
  - Nursery Field는 owner node의 spawn 준비를 돕습니다.
  - Mutation Site는 owner node volatility와 Trait Fork를 강화합니다.
  - Watchline, Archive Cache, Exchange Zone은 관련 trait을 강화합니다.
  - sector defender 수가 influence, defense, stability 회복에 반영됩니다.

## Test Plan

- 먹이가 없을 때 node가 assigned guard post 방향으로 이동하는지 검증합니다.
- raid가 node energy와 cluster relation에 영향을 주는지 검증합니다.
- absorption이 target node 일부를 source cluster로 흡수하는지 검증합니다.
- territory structure가 owner node 회복과 spawn 준비에 영향을 주는지 검증합니다.
- 없는 trait이 오염될 때 corrupted trait으로 추가되는지 검증합니다.
- 기존 회귀 테스트, build, lint, 브라우저 렌더링을 확인합니다.

## Verification

- `npm test -- --run`: 8 files, 32 tests passed
- `npm run build`: 통과
- `npm run lint`: 통과
- `git diff --check`: 통과
- 인앱 브라우저: 10초 주행 후 canvas 1개, Cluster Signals 표시, nodes 302, clusters 8, pressure 0%, stability 100%, console error 0개

## Assumptions

- 프레임드랍은 전체 node/resource 반복, Canvas grid 반복 stroke, LocalStorage 동기 저장이 합쳐져 발생하는 것으로 보고 병목을 줄였습니다.
- 직접 FPS 숫자는 인앱 브라우저 자동화 read-only 평가 환경 제약으로 확보하지 못했습니다.
- node가 자기 영토를 지키는 성향은 별도 UI 표시 없이 movement vector와 구조물 효과로 표현합니다.
