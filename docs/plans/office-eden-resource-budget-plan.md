# Office Eden Resource Budget 계획

## Summary

사용자가 체감한 frame drop의 직접 원인이 resource 과잉일 가능성이 높아 resource 수 자체를 낮추고, 모든 resource 생성 경로가 같은 예산을 통과하도록 정리했습니다. 핵심 원인은 `Resource Garden`이 territory마다 resource를 추가하면서 기존 `MAX_RESOURCES` cap을 우회할 수 있던 점입니다.

## Implementation Changes

- Resource Budget:
  - `resourceBudget.ts`를 추가했습니다.
  - `resourceLimitFor`, `enforceResourceBudget`, `appendBudgetedResources`, `trimResources`를 제공합니다.
  - 과잉 resource는 nutrition, signal radius, rarity 기준으로 가치가 높은 것만 남깁니다.
- Constants:
  - `INITIAL_RESOURCE_COUNT`: 170에서 120으로 감소
  - `MAX_RESOURCES`: 320에서 180으로 감소
  - `FAMINE_RESOURCE_TARGET`: 68에서 46으로 감소
  - `RESOURCE_BATCH_SIZE`: 18에서 10으로 감소
  - `STORAGE_SCHEMA_VERSION`: 4에서 5로 증가
- Ecology:
  - resource target base와 node 비례 증가량을 낮췄습니다.
  - convergence bonus를 낮췄습니다.
  - concentrated resource batch를 기존 2배에서 1.4배 수준으로 낮췄습니다.
- Engine:
  - tick 시작과 종료에 resource budget을 강제합니다.
  - replenish와 allocate resource가 공통 budget append를 사용합니다.
- Director:
  - resource surge trigger 기준을 낮췄습니다.
  - resource convergence가 한 번에 너무 많이 추가하지 않도록 조정했습니다.
  - surge/convergence 모두 공통 budget append를 사용합니다.
- Territory:
  - `Resource Garden` 생산 확률과 batch size를 낮췄습니다.
  - garden은 `resourceTargetFor(world) + RESOURCE_BATCH_SIZE` 근처까지만 생산합니다.
  - garden 생산도 공통 budget append를 통과합니다.

## Test Plan

- 초기 world가 낮아진 `MAX_RESOURCES` cap을 사용하는지 검증합니다.
- 기존 snapshot에 cap을 초과한 resource가 있어도 첫 tick에서 정리되는지 검증합니다.
- Resource Garden이 cap을 넘겨 resource를 생산하지 않는지 검증합니다.
- 기존 ecology/performance 회귀 테스트, build, lint, 브라우저 렌더링을 확인합니다.

## Verification

- `npm test -- --run`: 9 files, 35 tests passed
- `npm run build`: 통과
- `npm run lint`: 통과
- 인앱 브라우저: reload 후 resource 1267, 10초 주행 후 resource 1652, nodes 245, clusters 8, pressure 48%, canvas 1개, console error 0개

## Assumptions

- Dashboard의 `Resource` 값은 resource 개수가 아니라 resource amount 총량입니다. 실제 렌더링 부하는 resource count에 더 직접적으로 영향을 받으므로 count cap을 우선 낮췄습니다.
- schema version 5로 올려 기존 localStorage snapshot을 새 월드로 교체하는 것이 현재 체감 성능 개선에 가장 빠르고 안전합니다.
