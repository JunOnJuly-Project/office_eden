# Office Eden Ecology Pressure 적용 계획

## 목표

Deep Ecology 이후 노드가 항상 420 근처에 머무르는 문제를 줄이고, 큰 사건 이후 population이 100~200대까지 출렁이는 생태계 압력 모델을 추가한다. 구역은 15x15까지 세밀하게 쪼개고, Lead Node는 시각적으로 더 분명하게 보이게 한다.

## 구현 결과

- `SECTOR_COLUMNS`와 `SECTOR_ROWS`를 15로 늘려 225개 sector를 생성한다.
- `schemaVersion`을 3으로 올리고 `WorldState.ecology`를 추가했다.
- `EcologyState`는 famine, war, resource concentration duration을 기록한다.
- `NODE_SOFT_CAP` 이후 energy drain 증가, replication 감소, resource target 감소가 적용된다.
- 과밀과 고압력이 동시에 발생하면 `great-famine`이 확정 발동한다.
- 대기근은 resource를 줄이고, node energy와 생존율을 낮추며, 이후 일정 tick 동안 resource spawn을 억제한다.
- `territory-war`는 contested/crowded sector의 node를 소모한다.
- `resource-convergence`는 특정 sector에 resource pocket을 만든다.
- 작은 sector에 맞춰 territory claim/contest/shift 임계값을 낮췄다.
- territory claim/shift 로그는 제한해 큰 이벤트가 Activity Log에서 묻히지 않게 했다.
- Lead Node는 일반 node보다 크게, variant Lead Node는 더 크게 렌더링한다.

## 검증

- 15x15 sector grid 생성 테스트
- great famine resource/node 감소 테스트
- famine 중 resource 자연 회복 억제 테스트
- territory war casualty 테스트
- resource convergence sector 집중 테스트
- 브라우저 reset 후 30초 지점 node 146, console error 0개 확인

## 다음 후보

- famine/war/resource pocket 상태를 HUD badge로 표시
- sector hover inspector 추가
- population graph와 event timeline 추가
- 대기근 이후 살아남은 lineage에 전용 trait 보상 추가
