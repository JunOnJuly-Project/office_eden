# Office Eden Territory Expansion 계획

## 목표

- node들이 자신의 영토만 방어하는 상태에 갇히지 않도록 자동 확장 캠페인을 추가합니다.
- 특정 종족이 frontier sector를 노리고 이동, claim pressure, contest 상태를 만들게 합니다.
- 사용자 조작 없이도 방어, 확장, 점령 압력이 번갈아 발생하도록 합니다.

## 변경 범위

- `territoryExpansion.ts`
  - active expansion 여부, 후보 cluster/sector 탐색, campaign state 적용을 담당합니다.
  - 후보는 종족 이동 성향, population, territory 수, resource density, 인접 frontier 여부로 선정합니다.
- `director.ts`
  - `territory-expansion` 이벤트를 추가합니다.
  - famine/war 중에는 확장을 억제하고, 안정기·굶주림·과밀 조건에서 확장 전선을 엽니다.
- `movement.ts`
  - expansion campaign 중 일부 node와 Lead Node가 대상 frontier sector로 이동합니다.
  - 대상 sector의 resource에는 expansion bonus를 부여합니다.
- `territory.ts`
  - expansion front가 대상 영토에 지속적인 claim pressure를 남깁니다.
  - 아직 node가 도착하기 전에도 contest 후보로 유지되어 전선이 사라지지 않게 합니다.
- `chronicle.ts`
  - 확장 중인 종족을 `Expansion Vanguard`로 표시합니다.

## 검증 계획

- expansion event가 `EcologyState`에 cluster/sector/until tick을 기록하는지 테스트합니다.
- expansion 중인 Lead Node가 대상 frontier sector 방향으로 이동하는지 테스트합니다.
- active expansion front가 대상 영토에 claim pressure를 누적하는지 테스트합니다.
- `npm test -- --run`, `npm run lint`, `npm run build`를 통과시킵니다.
- 인앱 브라우저에서 canvas, Chronicle, console error, layout overflow를 확인합니다.
