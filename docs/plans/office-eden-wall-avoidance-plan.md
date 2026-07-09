# Office Eden Wall Avoidance 계획

## 목표

- 화면 가장자리에 붙은 node가 바깥 방향 velocity를 유지한 채 정지하거나 떨리는 현상을 줄입니다.
- Resource Budget 단계의 성능 제한은 유지하면서 movement 안정성만 좁게 보정합니다.
- 먹이가 없을 때도 node가 자신의 영토, Lead Node, 주변 밀도, 세계 경계를 함께 고려하도록 합니다.

## 변경 범위

- `movement.ts`
  - 세계 경계 근처에서 안쪽으로 미는 wall avoidance vector를 movement scoring에 추가합니다.
  - wall avoidance는 별도 target이 아니라 attraction, social, lead, crowd, guard post와 합성되는 보조 압력으로 둡니다.
- `geometry.ts`
  - 경계 clamp 시 바깥쪽 velocity를 안쪽으로 반사하는 `keepInsideWorldWithBounce`를 추가합니다.
  - 반사 속도에는 최소 rebound를 둬서 node가 경계에 붙은 채 0에 가까운 속도로 굳지 않게 합니다.
- `engine.ts`
  - 먹이 target이 없는 경우에도 drift 전용 경로로 빠지지 않고 `decideMovement` 결과를 사용합니다.
  - 위치 보정 후 반사된 velocity를 node 상태에 저장합니다.

## 검증 계획

- 왼쪽과 오른쪽 경계를 향한 velocity가 안쪽으로 반사되는지 단위 테스트합니다.
- 경계에 붙은 node가 다음 tick에서 안쪽으로 돌아오는지 회귀 테스트합니다.
- `npm test -- --run`, `npm run lint`, `npm run build`를 통과시킵니다.
- 인앱 브라우저에서 reload 후 canvas와 console error를 확인합니다.

## 다음 후보

- edge pressure를 종족 성향이나 territory 위치에 따라 다르게 조절합니다.
- HUD에 resource count, famine, war, convergence, defection 상태 badge를 별도로 표시합니다.
- node stuck metric을 개발용 overlay로 노출해 장시간 관찰 시 회귀를 쉽게 잡습니다.
