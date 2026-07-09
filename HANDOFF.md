# Office Eden HANDOFF

스키마: v2  
현재 브랜치: `feature/simulation/mvp`  
최근 확인일: 2026-07-09

## 1. 프로젝트 개요

Office Eden은 업무 화면 한켠에 띄울 수 있는 미니멀 픽셀 기반 자율 노드 시뮬레이션입니다. 겉으로는 시스템 모니터링 대시보드처럼 보이고, 내부에서는 Node가 Resource를 찾고 Replication/Termination을 반복하며 Cluster의 흥망을 Activity Log로 남깁니다.

## 2. 다른 PC에서 이어받기

필수 도구:
- Node.js 24+
- npm 11+
- Git

실행:
```bash
npm install
npm run dev
```

검증:
```bash
npm test -- --run
npm run build
```

시크릿:
- 현재 MVP는 외부 API와 비밀값을 사용하지 않습니다.
- 환경 예시는 `.env.example`을 참고합니다.

## 3. 현재 진행 상태

완료:
- Vite + React + TypeScript 기반 웹 MVP 스캐폴딩
- Canvas Pixel Field, Dashboard Mode, Mini Widget Mode
- seeded RNG 기반 SimulationEngine
- Resource 섭취, Replication, Termination, Cluster/Sector/Metrics 갱신
- Director 이벤트 v1: Resource Surge, Resource Drought, Cluster Deprecation, Dominant Cluster, Recovery Window
- LocalStorage snapshot/archive
- Daily Summary, Longest Active Node, Quiet Champion, Most Resilient Cluster 기록

블로커:
- 없음

다음 작업:
- Pixel Only Mode, Terminal Mode, Analyst Mode 후속 설계
- IndexedDB 저장소 이전
- Cluster Split/Merge와 Trait 효과 강화

## 4. 방법론 강제 규칙

- 문서/주석/커밋 메시지는 한국어로 작성합니다.
- 앱 로그 문장은 기획서 톤에 맞춰 영어 업무형 문장을 유지합니다.
- 핵심 시뮬레이션 로직은 UI와 분리하고 Vitest로 검증합니다.
- 브랜치 전략은 GitHub Flow를 따릅니다.

## 5. 재개 체크리스트

- [ ] `git status --porcelain` 확인
- [ ] 현재 브랜치가 `feature/simulation/mvp`인지 확인
- [ ] `npm install` 실행
- [ ] `npm test -- --run` 실행
- [ ] `npm run build` 실행
- [ ] `npm run dev`로 화면 확인

## 6. 참고 자료

- 원본 기획서: `C:/Users/NOAATS/Downloads/office_eden_project_design.md`
- MVP 계획서: `docs/plans/office-eden-mvp-plan.md`
