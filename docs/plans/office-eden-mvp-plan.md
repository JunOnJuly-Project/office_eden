# Office Eden 확장형 MVP 계획

## 요약

1차 MVP는 회사 화면 한켠에 켜둘 수 있는 미니멀 Canvas 자율 노드 시뮬레이터를 목표로 합니다. 랜딩 페이지 없이 Dashboard Mode를 첫 화면으로 제공하고, 시간이 지나며 Node, Resource, Cluster, Event, Records가 조용히 변하도록 구성합니다.

## 핵심 구현

- 프로젝트 기반 문서: `HANDOFF.md`, `README.md`, `CHANGELOG.md`, `.env.example`, `.gitignore`, `templates/handoff.schema.json`
- 웹 스택: Vite, React, TypeScript, Canvas API, Zustand, TailwindCSS, Vitest
- 시뮬레이션: seeded RNG, Node 이동, Resource 탐색/섭취, Replication, Termination, Cluster/Sector/Metrics 갱신
- Director: Resource Surge, Resource Drought, Cluster Deprecation, Dominant Cluster, Recovery Window
- 관찰 재미: Daily Summary, Longest Active Node, Quiet Champion, Most Resilient Cluster
- 저장: LocalStorage snapshot/archive, `schemaVersion` 포함

## 테스트 기준

- 같은 seed와 tick 입력은 같은 결과를 생성해야 합니다.
- Resource 섭취, Termination, Metrics 갱신은 단위 테스트로 확인합니다.
- Director는 주요 조건별 이벤트 후보를 반환해야 합니다.
- Dashboard 첫 화면은 Canvas, Metrics, Activity Log를 렌더링해야 합니다.
- `npm test -- --run`과 `npm run build`를 통과해야 합니다.

## 후속 범위

- Pixel Only Mode, Terminal Mode, Analyst Mode
- Sector 기반 사건 다양화
- Cluster Split/Merge
- IndexedDB 저장소 이전
- Tauri 데스크톱 앱 확장
