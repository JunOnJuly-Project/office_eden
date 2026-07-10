# Office Eden Creature Behavior 계획

## 목표

- node가 항상 최적 경로만 따르지 않고 배고픔, 공포, 소속감, 호기심, 복수심, 방랑 욕구처럼 비효율적인 생물적 선택을 하게 만듭니다.
- 같은 종족 안에서도 역할, bond, faction, ritual site, internal feud가 생기도록 하여 무리와 사회의 느낌을 강화합니다.
- UI 조작 없이도 movement, resource scoring, Chronicle에서 행동 분화가 드러나게 합니다.

## 추가 시스템

- `DriveState`
  - hunger, fear, belonging, curiosity, dominance, rest, spawn, revenge, wanderlust를 node별로 계산합니다.
  - energy, resource pressure, war/famine, memory, role, Lead Node 상태에 따라 결정됩니다.
- `RoleState`
  - forager, guard, scout, follower, raider, challenger, elder, exile, carrier, strange를 node별로 배정합니다.
  - role은 movement weight와 target 선택에 영향을 줍니다.
- `MemoryMap`
  - cluster별 선호 sector, 공포 sector, 원한 cluster, sanctuary 기억을 저장합니다.
  - 기억은 매 tick 감쇠되고 새 signal로 다시 강화됩니다.
- `ScentTrail`
  - food, fear, war, home, ritual 흔적을 world에 남깁니다.
  - 흔적은 resource scoring과 movement vector에 영향을 주고 시간이 지나면 사라집니다.
- `Bond/Faction`
  - 가까이 지낸 node는 bond를 갖고 서로 약하게 끌립니다.
  - cluster 내부에 leader-loyal, border-guard, hunger-band, wander-cult, splinter-pact, challenger-ring faction이 생깁니다.
- `Ritual/Internal War`
  - Lead Node 주변에 follower가 모이면 ritual site가 생깁니다.
  - faction pressure가 loyalty보다 높아지면 internal feud 이벤트가 발생하고 Faction Scar를 남깁니다.

## 변경 범위

- `creatureBehavior.ts`
  - creature state 생성, 갱신, faction/ritual/event 적용을 담당합니다.
- `engine.ts`
  - node 이동 전에 `updateCreatureBehavior`를 실행합니다.
- `movement.ts`
  - drive, role, memory, scent, bond를 movement vector와 resource scoring에 반영합니다.
- `director.ts`
  - `ritual-gathering`, `internal-feud` 이벤트를 발생시킵니다.
- `chronicle.ts`
  - Ritual Gathering, Internal Feud, Ritual Keepers, Fractious Court 상태를 표시합니다.
- `storage.ts`
  - schema version 9와 `creature.lastUpdatedTick`을 검증합니다.

## 검증 계획

- 낮은 energy node가 hunger drive와 forager role을 얻는지 테스트합니다.
- food scent가 resource score를 높이는지 테스트합니다.
- fear drive가 target sector에서 멀어지는 movement를 만드는지 테스트합니다.
- Lead Node 주변 follower 밀집이 ritual site를 만드는지 테스트합니다.
- internal feud가 faction member energy와 cluster trait에 영향을 주는지 테스트합니다.
- `npm test -- --run`, `npm run lint`, `npm run build`를 통과시킵니다.
