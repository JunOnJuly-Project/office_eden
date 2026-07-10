# 변경 이력

## 0.11.0 - 2026-07-10

- 점들이 더 인간/짐승처럼 보이도록 `Creature Behavior` 행동 레이어를 추가했습니다.
- node별 `DriveState`와 `RoleState`를 추가해 배고픔, 공포, 소속감, 호기심, 지배욕, 휴식, 번식 충동, 복수심, 방랑 욕구가 movement에 반영됩니다.
- cluster별 `MemoryMap`을 추가해 선호 sector, 공포 sector, 원한 cluster, sanctuary 기억이 누적되고 감쇠됩니다.
- food/fear/war/home/ritual `ScentTrail`을 추가해 먹이 냄새, 공포 흔적, 전쟁 흔적, 고향 신호, 의식 신호가 resource scoring과 이동 vector에 반영됩니다.
- bond, faction, ritual site, internal feud를 추가해 같은 종족 안에서도 결속, 파벌, 의식, 내분이 발생합니다.
- Chronicle에 Ritual Gathering, Internal Feud, Ritual Keepers, Fractious Court 상태를 표시합니다.
- creature behavior state를 위해 schema version을 9로 올리고 회귀 테스트를 추가했습니다.

## 0.10.0 - 2026-07-10

- 예측 불가능성을 높이기 위해 `Wild Ecology` 돌발 사건 계층을 추가했습니다.
- `wild-migration`, `schism`, `anomaly-bloom`, `resource-mutation`, `leader-frenzy` Director 이벤트를 추가했습니다.
- wild event는 node 이동, cluster 분열, resource 변질, variant 생성, Lead Node 광신 강화, 새 trait 흔적을 남깁니다.
- movement scoring에 wild attraction을 추가해 로그뿐 아니라 점들의 실제 움직임도 흔들리게 했습니다.
- Chronicle mood에 `wild`를 추가하고 종족 기억에 Nomad Pulse, Splinter House, Anomaly Touched, Resource Heretics, Frenzy Court 상태가 표시되도록 했습니다.
- ecology wild state를 위해 schema version을 8로 올리고 회귀 테스트를 추가했습니다.

## 0.9.0 - 2026-07-10

- 특정 종족이 frontier sector로 나아가는 `territory-expansion` Director 이벤트를 추가했습니다.
- 확장 캠페인 중인 종족의 일부 node와 Lead Node가 대상 섹터로 이동하도록 movement scoring에 expansion vector를 추가했습니다.
- expansion front가 대상 영토에 지속적인 claim pressure를 남기고 contest 후보로 유지되도록 했습니다.
- Chronicle의 종족 기억에 `Expansion Vanguard` 상태가 표시되도록 했습니다.
- ecology expansion state를 위해 schema version을 7로 올리고 회귀 테스트를 추가했습니다.

## 0.8.0 - 2026-07-09

- 사용자 조작 없이 세계 상태를 읽을 수 있도록 `World Chronicle` UI를 추가했습니다.
- `ClimateState`를 추가하고 Bloom, Dry Spell, Static Storm, Long Quiet 계절이 resource target, energy drain, mutation pressure에 영향을 주도록 했습니다.
- Cluster별 `SpeciesMemory`와 Lead Node 기반 `LeaderSpotlight`를 자동 생성합니다.
- chronicle snapshot을 위해 schema version을 6으로 올렸습니다.
- autonomous chronicle 회귀 테스트와 대시보드 렌더링 테스트를 추가했습니다.

## 0.7.0 - 2026-07-09

- node가 화면 가장자리에 붙어 움직이지 않는 현상을 줄이기 위해 wall avoidance vector를 movement scoring에 추가했습니다.
- 위치가 세계 경계에 clamp될 때 바깥 방향 velocity를 안쪽 방향으로 반사하도록 `keepInsideWorldWithBounce`를 추가했습니다.
- 먹이 target이 없는 node도 임의 drift가 아니라 guard post, Lead influence, crowd, wall avoidance가 포함된 `decideMovement` vector를 따르도록 변경했습니다.
- 가장자리 반사와 stuck node 회복 회귀 테스트를 추가했습니다.

## 0.6.0 - 2026-07-09

- resource 과잉으로 인한 frame drop을 줄이기 위해 기본 resource cap을 180개로 낮췄습니다.
- `Resource Budget` 공통 모듈을 추가해 engine, director, territory가 같은 cap을 사용하도록 했습니다.
- `Resource Garden`이 territory 수만큼 무제한 누적되던 경로를 막고, 낮은 확률의 소량 생산으로 제한했습니다.
- resource target, famine target, convergence bonus, resource batch size를 낮췄습니다.
- 오래된 snapshot에 과잉 resource가 있어도 첫 tick에서 cap 이하로 정리합니다.
- schema version을 5로 올려 기존 과잉 resource snapshot을 새 월드로 교체합니다.
- resource budget 회귀 테스트를 추가했습니다.

## 0.5.0 - 2026-07-09

- frame drop 완화를 위해 movement, resource consume, pair spawn, interaction이 전체 배열 대신 주변 sector 후보를 사용하도록 최적화했습니다.
- Canvas 렌더링에서 매 tick 해상도 재설정을 제거하고, 640개 sector stroke를 grid path 렌더링으로 줄였습니다.
- LocalStorage snapshot 저장 간격을 늘려 주기적인 동기 저장 hitch를 완화했습니다.
- node별 territory guard post를 배정해 모든 node가 우두머리나 먹이만 따라 한 덩어리로 몰리지 않도록 했습니다.
- 먹이가 없을 때는 자신의 영토 방어 위치로 돌아가며, contested territory는 guard weight가 더 강해집니다.
- raid, alliance, absorption이 cluster trait뿐 아니라 relation, node energy, 일부 node 흡수에 영향을 주도록 확장했습니다.
- 없는 trait이 오염될 때도 corrupted trait 흔적이 남도록 변경했습니다.
- Recovery Buffer, Nursery Field, Watchline, Archive Cache, Exchange Zone, Mutation Site의 효과를 node와 trait에 반영했습니다.
- Performance Guardians 회귀 테스트를 추가했습니다.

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
