# Office Eden 확장형 MVP 계획

## 요약

1차 MVP는 업무 화면 한쪽에 켜둘 수 있는 미니멀 Canvas 자율 Node 시뮬레이션을 목표로 했다. 첫 화면은 랜딩 페이지가 아니라 Dashboard Mode이며, Node, Resource, Cluster, Event, Records가 실시간으로 변하는 관찰형 경험을 제공한다.

## 구현 범위

- 프로젝트 기반 문서: `HANDOFF.md`, `README.md`, `CHANGELOG.md`, `.env.example`, `.gitignore`, `templates/handoff.schema.json`
- 기술 스택: Vite, React, TypeScript, Canvas API, Zustand, TailwindCSS, Vitest
- 시뮬레이션: seeded RNG, Node 이동, Resource 탐색/섭취, Replication, Termination, Cluster/Sector/Metrics 갱신
- Director: Resource Surge, Resource Drought, Cluster Deprecation, Dominant Cluster, Recovery Window
- 관찰 기록: Daily Summary, Longest Active Node, Quiet Champion, Most Resilient Cluster
- 저장: LocalStorage snapshot/archive, `schemaVersion` 포함

## 테스트 기준

- 같은 seed와 tick 입력은 같은 결과를 생성해야 한다.
- Resource 섭취, Termination, Metrics 갱신을 단위 테스트로 확인한다.
- Director는 주요 조건별 이벤트 후보를 반환해야 한다.
- Dashboard 첫 화면은 Canvas, Metrics, Activity Log를 렌더링해야 한다.
- `npm test -- --run`과 `npm run build`를 통과해야 한다.

## 후속 범위

- Deep Ecology: 종족 성격, Lead Node, 돌연변이, 영토, 종족 간 상호작용
- Pixel Only Mode, Terminal Mode, Analyst Mode
- IndexedDB 저장소 이전
- Tauri 데스크톱 앱 확장
