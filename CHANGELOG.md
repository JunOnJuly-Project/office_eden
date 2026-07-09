# 변경 이력

## 0.3.0 - 2026-07-09

- 15x15 세밀 sector grid로 확장
- `EcologyState` 추가와 schema version 3 적용
- 과밀/고압력 기반 대기근 이벤트 추가
- 대기근 중 resource 자연 spawn 억제, energy drain 증가, replication 억제 적용
- territory war와 resource convergence 이벤트 추가
- 작은 sector에 맞춰 territory claim/contest/shift 기준 조정
- territory 로그 폭주를 줄여 주요 이벤트가 묻히지 않도록 정제
- Lead Node와 variant Lead Node를 더 크게 렌더링
- Ecology pressure 회귀 테스트 추가

## 0.2.0 - 2026-07-09

- Deep Ecology 시뮬레이션 확장
- 8개 종족 프로필과 종족별 먹이/섹터/이동/사회/충돌/돌연변이 성향 추가
- Lead Node 선출, 승계, variant Lead 동화 파동 추가
- Trait level, XP, stability, contamination, hybrid/corrupted/absorbed source 모델 추가
- spontaneous/resource/sector/leader/absorption/alliance/crisis 기반 돌연변이와 VariantLineage 추가
- 영토 claim, 발전, contested sector, 선호 resource spawn 효과 추가
- Resource scoring 기반 이동과 raid/alliance/absorption 상호작용 추가
- Canvas 영토 tint와 Cluster Signals UI 추가
- Tauri v2 위젯 앱 설정과 `tauri:dev`, `tauri:build` 스크립트 추가
- schema version 2 snapshot 검증과 오래된 snapshot 방어 처리 추가

## 0.1.0 - 2026-07-09

- Office Eden MVP 초기 구현
- Canvas 기반 Pixel Field와 Dashboard/Mini Widget UI 추가
- seeded RNG 기반 SimulationEngine, Director 이벤트, 기록 시스템 추가
- LocalStorage snapshot/archive 저장 추가
- HANDOFF, README, 계획 문서 추가
