# Office Eden Wild Ecology 계획

## 목표

- 현재 세계가 너무 규칙적이고 방어적인 느낌을 주는 문제를 줄입니다.
- 사용자가 조작하지 않아도 돌발 사건이 세계의 이동, 종족 관계, 먹이, 우두머리, 돌연변이를 흔들게 합니다.
- 성능을 해치지 않도록 wild event는 Director 주기의 상태 기반 사건으로 처리합니다.

## 추가 사건

- `wild-migration`
  - 특정 cluster 일부 node를 낯선 sector로 이동시킵니다.
  - 이후 movement scoring이 wild sector로 끌어당겨 이주 여운을 남깁니다.
- `schism`
  - 한 cluster 내부 일부 node가 다른 cluster로 갈라져 들어갑니다.
  - source에는 Fractured Lineage 오염, target에는 Splinter Pact 흔적이 남습니다.
- `anomaly-bloom`
  - 특정 sector에 이상 resource와 variant node가 생깁니다.
  - cluster에는 Anomaly Sense trait이 강화됩니다.
- `resource-mutation`
  - 특정 sector의 resource type이 dense, unstable, rare로 변질됩니다.
  - cluster에는 Resource Heresy trait이 남습니다.
- `leader-frenzy`
  - Lead Node의 energy, leadership, influence radius가 급증합니다.
  - 일부 추종 node가 group 상태로 흔들리고 Frenzy Crown trait이 강화됩니다.

## 변경 범위

- `wildEcology.ts`
  - wild event 선택, 적용, active state, wild attraction helper를 담당합니다.
- `director.ts`
  - cooldown, population, stability, pressure 기반으로 wild event를 발생시킵니다.
- `movement.ts`
  - wild target cluster node 일부가 wild sector로 끌리는 vector를 추가합니다.
  - wild sector resource에는 scoring bonus를 부여합니다.
- `chronicle.ts`
  - mood `wild`와 wild 종족 기억 상태를 표시합니다.
- `types.ts`
  - `WildEventKind`, wild ecology state, wild event log type을 추가합니다.

## 검증 계획

- wild migration이 node를 target sector로 이동시키는지 테스트합니다.
- schism이 node 일부를 다른 cluster로 갈라놓는지 테스트합니다.
- anomaly bloom이 variant와 resource 변질을 만드는지 테스트합니다.
- leader frenzy가 Lead Node와 Chronicle mood를 바꾸는지 테스트합니다.
- wild attraction이 movement vector를 만드는지 테스트합니다.
- `npm test -- --run`, `npm run lint`, `npm run build`를 통과시킵니다.
