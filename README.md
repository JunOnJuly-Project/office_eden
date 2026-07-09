# Office Eden

Office Eden은 업무 화면 한켠에 켜둘 수 있는 미니멀 픽셀 기반 자율 노드 시뮬레이션입니다. Canvas 위의 작은 Node들이 Resource를 찾고, Replication과 Termination을 반복하며, Director가 상태 기반 이벤트를 Activity Log로 남깁니다.

## 실행

```bash
npm install
npm run dev
```

## 검증

```bash
npm test -- --run
npm run build
```

## 현재 MVP

- Dashboard Mode: Pixel Field, Metrics, Activity Log
- Mini Widget Mode: 업무 화면 한켠에 둘 수 있는 축소 모드
- SimulationEngine: Node 이동, Resource 섭취, Replication, Termination
- Director v1: Resource Surge, Resource Drought, Cluster Deprecation, Dominant Cluster, Recovery Window
- Records: Daily Summary, Longest Active Node, Quiet Champion, Most Resilient Cluster
- Persistence: LocalStorage snapshot/archive

## 재개 문서

다른 PC나 세션에서 이어받을 때는 [HANDOFF.md](./HANDOFF.md)를 먼저 확인합니다.
