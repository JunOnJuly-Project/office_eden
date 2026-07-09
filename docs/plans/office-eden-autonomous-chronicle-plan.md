# Office Eden Autonomous Chronicle 계획

## 목표

- 사용자 조작 없이도 세계의 변화가 읽히는 관찰 레이어를 추가합니다.
- 계절/기후가 resource, energy, mutation 압력을 자동으로 흔들게 합니다.
- 종족별 기억과 우두머리 서사를 생성해 오래 켜둘수록 세계사가 쌓이게 합니다.

## 변경 범위

- `climate.ts`
  - Bloom, Dry Spell, Static Storm, Long Quiet 계절을 tick 기반으로 순환합니다.
  - 계절은 resource multiplier, drain multiplier, mutation pressure를 가집니다.
- `chronicle.ts`
  - `ChronicleState`, `SpeciesMemory`, `LeaderSpotlight`, `ChronicleEntry`를 갱신합니다.
  - season shift, Lead Node 상태, 종족 pressure, relation, trait를 자동 요약합니다.
- Simulation integration
  - `resourceTargetFor`, `resourceBatchSizeFor`, `energyDrainMultiplier`, mutation probability가 climate를 반영합니다.
  - schema version을 6으로 올려 기존 snapshot과 새 chronicle state를 분리합니다.
- UI
  - `WorldChronicle` 컴포넌트를 추가해 Climate, Species Memory, Leader Spotlight, Chronicle Timeline을 표시합니다.
  - Mini Widget에는 현재 climate label을 짧게 표시합니다.

## 비범위

- 사용자가 직접 조절하는 slider, toggle, sandbox control은 추가하지 않습니다.
- 계절을 수동으로 바꾸거나 특정 종족을 직접 선택하는 기능은 이번 단계에 포함하지 않습니다.

## 검증 계획

- 초기 world가 chronicle과 climate를 가진다는 것을 테스트합니다.
- season shift가 chronicle entry를 남기는지 테스트합니다.
- Dry Spell이 Bloom보다 resource target을 낮추는지 테스트합니다.
- Lead Node spotlight 생성과 대시보드 렌더링을 테스트합니다.
- `npm test -- --run`, `npm run lint`, `npm run build`를 통과시킵니다.
