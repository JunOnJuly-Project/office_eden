# 변경 이력

## 0.4.0 - 2026-07-09

- sector grid를 32x20으로 확장하고 node/resource spatial index를 추가해 세분화 비용을 줄였습니다.
- Lead Node가 살아 있는 동안 유지되도록 변경하고, node의 나이 기반 자연사를 제거했습니다.
- 번식을 단독 복제에서 인접한 같은 Cluster 두 Node 사이의 쿨타임 기반 pair spawn으로 변경했습니다.
- dominant Cluster가 장기 독점하지 않도록 일부 node가 약한 Cluster로 변절하는 defection wave 이벤트를 추가했습니다.
- 먹이 추적 중 vibration을 줄이기 위해 velocity smoothing과 목표 근처 감속을 적용했습니다.
- 선호 resource와 home territory proximity가 이동 점수에 더 크게 반영되도록 조정했습니다.
- territory 점령을 즉시 전환이 아니라 누적 claim pressure, 종족 성향, resource pressure, Lead 체류, 방어 구조물 조건으로 세분화했습니다.
- schema version 4 snapshot 검증과 ecology dynamics 회귀 테스트를 추가했습니다.

## 0.3.0 - 2026-07-09

- 15x15 micro sector grid로 확장했습니다.
- `EcologyState`를 추가하고 schema version 3을 적용했습니다.
- 과밀/고압력 기반 대기근 이벤트를 추가했습니다.
- 대기근 중 resource 자연 spawn 통제, energy drain 증가, replication 통제를 적용했습니다.
- territory war와 resource convergence 이벤트를 추가했습니다.
- micro sector에 맞춰 territory claim/contest/shift 기준을 조정했습니다.
- territory 로그 빈도를 줄여 주요 이벤트가 묻히지 않도록 정리했습니다.
- Lead Node와 variant Lead Node를 더 크게 렌더링했습니다.
- Ecology pressure 회귀 테스트를 추가했습니다.

## 0.2.0 - 2026-07-09

- Deep Ecology 시뮬레이션을 확장했습니다.
- 8개 종족 프로필과 종족별 먹이/섹터/이동/사회/충돌/돌연변이 성향을 추가했습니다.
- Lead Node 선정, 혈계, variant Lead 동화 파동을 추가했습니다.
- Trait level, XP, stability, contamination, hybrid/corrupted/absorbed source 모델을 추가했습니다.
- spontaneous/resource/sector/leader/absorption/alliance/crisis 기반 돌연변이와 VariantLineage를 추가했습니다.
- 영토 claim, 발전, contested sector, 선호 resource spawn 효과를 추가했습니다.
- Resource scoring 기반 이동과 raid/alliance/absorption 상호작용을 추가했습니다.
- Canvas 영토 tint와 Cluster Signals UI를 추가했습니다.
- Tauri v2 위젯 앱 설정과 `tauri:dev`, `tauri:build` 스크립트를 추가했습니다.
- schema version 2 snapshot 검증과 오래된 snapshot 방어 처리를 추가했습니다.

## 0.1.0 - 2026-07-09

- Office Eden MVP 초기 구현을 완료했습니다.
- Canvas 기반 Pixel Field와 Dashboard/Mini Widget UI를 추가했습니다.
- seeded RNG 기반 SimulationEngine, Director 이벤트, 기록 시스템을 추가했습니다.
- LocalStorage snapshot/archive 저장을 추가했습니다.
- HANDOFF, README, 계획 문서를 추가했습니다.
