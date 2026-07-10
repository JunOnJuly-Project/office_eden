# Office Eden HANDOFF

스키마: v2
현재 브랜치: `feature/simulation/creature-behavior`
최근 확인일: 2026-07-10

## 1. 프로젝트 개요

Office Eden은 업무 화면 한쪽에 켜두는 미니멀 자율 생태계 시뮬레이션입니다. Deep Ecology 단계에서는 종족 성격, Lead Node, 돌연변이, trait 융화/오염, 영토 claim/contest, raid/alliance/absorption 상호작용을 구현했습니다. Ecology Pressure 단계에서는 대기근, territory war, resource convergence, 과밀 통제 모델을 추가했습니다. Ecology Dynamics 단계에서는 32x20 sector, sticky Lead Node, pair spawn, defection wave, movement smoothing, 누적 claim pressure 기반 territory occupation을 추가했습니다. Performance Guardians 단계에서는 주변 sector 후보 기반 최적화, Canvas grid path 렌더링, node별 territory guard post를 추가했습니다.

Resource Budget 단계에서는 resource 과잉으로 인한 frame drop을 줄이기 위해 `MAX_RESOURCES`를 180으로 낮추고, `Resource Budget` 공통 모듈을 추가했습니다. engine, director, territory, 수동 allocate resource가 모두 같은 cap을 통과합니다. 특히 `Resource Garden`이 territory 수만큼 resource를 계속 누적하던 경로를 막고, 낮은 확률의 소량 생산으로 제한했습니다. schema version은 5로 올라갔고, 기존 과잉 resource snapshot은 새 월드로 교체됩니다.

Wall Avoidance 단계에서는 일부 node가 화면 가장자리에 붙어 움직이지 않는 현상을 줄였습니다. movement scoring에 세계 경계 안쪽으로 미는 wall avoidance vector를 추가했고, 경계 clamp 시 바깥 방향 velocity를 안쪽으로 반사합니다. 먹이 target이 없을 때도 임의 drift로 빠지지 않고 guard post, Lead influence, crowd, wall avoidance가 포함된 `decideMovement` vector를 따르도록 변경했습니다.

Autonomous Chronicle 단계에서는 사용자 조작 없이 세계사가 읽히도록 `World Chronicle`을 추가했습니다. Bloom, Dry Spell, Static Storm, Long Quiet 계절이 resource target, energy drain, mutation pressure를 흔들고, 각 Cluster는 `SpeciesMemory`와 Lead Node 기반 `LeaderSpotlight`를 자동으로 생성합니다. schema version은 6으로 올라갔고, 기존 schema 5 snapshot은 새 월드로 교체됩니다.

Territory Expansion 단계에서는 node들이 자기 영토 방어에만 머무르지 않도록 특정 종족이 frontier sector로 나아가는 `territory-expansion` Director 이벤트를 추가했습니다. 확장 캠페인 중인 종족의 일부 node와 Lead Node는 대상 sector를 향해 이동하고, 대상 영토에는 지속적인 claim pressure가 쌓입니다. Chronicle에는 해당 종족이 `Expansion Vanguard`로 표시됩니다. schema version은 7로 올라갔고, 기존 schema 6 snapshot은 새 월드로 교체됩니다.

Wild Ecology 단계에서는 세계가 더 자유롭고 돌발적으로 흔들리도록 5종 wild event를 추가했습니다. `wild-migration`은 종족 일부를 낯선 sector로 이동시키고, `schism`은 종족 내부를 갈라 다른 cluster로 흘려보냅니다. `anomaly-bloom`은 local variant와 이상 resource를 만들고, `resource-mutation`은 먹이 성질을 바꾸며, `leader-frenzy`는 Lead Node와 추종 node를 과격하게 흔듭니다. Chronicle mood에는 `wild`가 추가되었고 schema version은 8로 올라갔습니다.

현재 Creature Behavior 단계에서는 node가 더 인간/짐승처럼 비효율적이고 사회적으로 움직이도록 욕구, 역할, 기억, 냄새길, bond, faction, ritual site, internal feud를 추가했습니다. 배고픔, 공포, 소속감, 호기심, 지배욕, 휴식, 번식 충동, 복수심, 방랑 욕구가 movement vector와 resource scoring에 반영되고, cluster별 기억과 scent trail은 시간이 지나며 감쇠됩니다. Chronicle에는 Ritual Gathering, Internal Feud, Ritual Keepers, Fractious Court 상태가 표시됩니다. schema version은 9로 올라갔습니다.

## 2. 다른 PC에서 이어받기

필수 도구:
- Node.js 24+
- npm 11+
- Git
- Tauri 실행 시 Rust/Cargo

설치와 실행:
```bash
npm install
npm run dev
```

검증:
```bash
npm test -- --run
npm run build
npm run lint
```

Tauri:
```bash
npm run tauri:dev
npm run tauri:build
```

주의:
- 현재 검증 환경에서는 `cargo`가 없어 `npm run tauri:dev`가 `program not found`로 실패했습니다.
- 브라우저 검증은 `http://127.0.0.1:5173/`에서 완료했습니다.
- LocalStorage snapshot은 `schemaVersion: 9`, Deep Ecology 필드, 32x20 sector, `chronicle.climate`, `creature.lastUpdatedTick`, `ecology.expansionUntilTick`, `ecology.wildUntilTick`, `ecology.lastDefectionTick`, node `lastSpawnTick`, territory `claimPressure`와 `occupationStyle`을 만족하지 않으면 무시하고 새 월드를 생성합니다.
- 세션 시작 규칙의 `git -C ~/.Codex pull --ff-only`는 `~/.Codex`가 git 저장소가 아니라 실패했습니다.

## 3. 현재 진행 상태

완료:
- Vite + React + TypeScript 기반 Office Eden MVP
- Canvas Pixel Field, Dashboard Mode, Mini Widget Mode
- `SpeciesProfile` 8종: Blue, Olive, Amber, Violet, Rose, Teal, Slate, Khaki
- 32x20 sector grid, node/resource spatial index, schema version 9
- resource cap 180, initial resource 120, batch size 10
- engine/director/territory/allocate resource 공통 resource budget 적용
- 오래된 과잉 resource snapshot 첫 tick 정리와 schema 9 리셋
- Resource Garden 생산량 제한과 cap 강제
- 가장자리 wall avoidance vector와 clamp bounce 보정
- 먹이 target이 없는 node도 guard post와 wall avoidance를 포함한 movement decision 유지
- 자동 계절/기후 기반 resource target, energy drain, mutation pressure 조정
- `World Chronicle`, `SpeciesMemory`, `LeaderSpotlight` 자동 관찰 레이어
- 특정 종족의 territory expansion campaign 이벤트와 frontier movement
- expansion front 기반 대상 영토 claim pressure 누적
- Wild Ecology 5종 이벤트: wild migration, schism, anomaly bloom, resource mutation, leader frenzy
- wild event 기반 node 이동, cluster 분열, resource 변질, variant 생성, Lead Node 광신 강화
- Chronicle `wild` mood와 wild 종족 기억 상태
- Creature Behavior 상태: node별 drive/role/bond/faction target, cluster별 memory, scent trail, faction, ritual site
- hunger/fear/belonging/curiosity/dominance/rest/spawn/revenge/wanderlust가 movement vector에 반영
- forager/guard/scout/follower/raider/challenger/elder/exile/carrier/strange 역할이 이동 성향을 분화
- food/fear/war/home/ritual scent trail과 memory affinity가 resource scoring에 반영
- ritual gathering과 internal feud Director 이벤트, Ritual Keepers/Fractious Court Chronicle 상태
- movement, resource consume, pair spawn, interaction의 주변 sector 후보 기반 최적화
- Canvas grid path 렌더링과 크기 변경 시 해상도 동기화
- LocalStorage snapshot 저장 간격 완화
- Lead Node 유지, node 자연사 제거, pair spawn, defection wave
- node별 territory guard post 배정과 contested territory 방어 성향
- Raid/alliance/absorption의 trait, relation, node energy, 일부 node 흡수 반영
- Recovery Buffer, Nursery Field, Watchline, Archive Cache, Exchange Zone, Mutation Site 구조물 효과
- Cluster Signals UI와 영토 tint
- Tauri v2 기본 위젯 창 설정

검증 완료:
- `npm test -- --run`: 14 files, 55 tests passed
- `npm run build`: 통과
- `npm run lint`: 통과
- 인앱 브라우저: `http://127.0.0.1:5173/`에서 Canvas 1196x994 렌더링, Dashboard/Cluster Signals/World Chronicle/Creature Chronicle 텍스트 표시, overflow 0건, console error 0건 확인

블로커:
- 로컬 환경에 Rust/Cargo가 없어 Tauri 데스크톱 창 실행은 미검증입니다.

다음 작업 후보:
- Rust/Cargo 설치 후 `npm run tauri:dev`로 실제 데스크톱 위젯 창 확인
- resource count를 별도 HUD metric으로 표시해 총량과 개수를 구분
- resource 색과 종족 선호를 UI legend로 표시
- IndexedDB 저장소 이전
- 대기근/전쟁/먹이 집중/변절 상태를 chronicle tone과 HUD badge로 더 선명하게 표시

## 4. 방법론과 강제 규칙

- 응답, 문서, 커밋 메시지는 한국어로 작성합니다.
- TypeScript 타입과 API 이름은 영어를 유지합니다.
- 시뮬레이션 로직과 UI는 분리하고 Vitest로 검증합니다.
- 브랜치 전략은 GitHub Flow를 따릅니다.
- 커밋 시 `HANDOFF.md`, `README.md`, `CHANGELOG.md`, `docs/plans/`를 함께 갱신합니다.

## 5. 공개 체크리스트

- [x] `git status --porcelain` 확인
- [x] 현재 브랜치가 `feature/simulation/creature-behavior`인지 확인
- [x] `npm test -- --run` 실행
- [x] `npm run build` 실행
- [x] `npm run lint` 실행
- [x] `npm run dev`로 브라우저 화면 확인
- [ ] Rust/Cargo 설치 후 `npm run tauri:dev` 확인

## 6. 참고 자료

- 원본 기획: `C:/Users/NOAATS/Downloads/office_eden_project_design.md`
- MVP 계획: `docs/plans/office-eden-mvp-plan.md`
- Deep Ecology 계획: `docs/plans/office-eden-deep-ecology-plan.md`
- Ecology Pressure 계획: `docs/plans/office-eden-ecology-pressure-plan.md`
- Ecology Dynamics 계획: `docs/plans/office-eden-ecology-dynamics-plan.md`
- Performance Guardians 계획: `docs/plans/office-eden-performance-guardians-plan.md`
- Resource Budget 계획: `docs/plans/office-eden-resource-budget-plan.md`
- Wall Avoidance 계획: `docs/plans/office-eden-wall-avoidance-plan.md`
- Autonomous Chronicle 계획: `docs/plans/office-eden-autonomous-chronicle-plan.md`
- Territory Expansion 계획: `docs/plans/office-eden-territory-expansion-plan.md`
- Wild Ecology 계획: `docs/plans/office-eden-wild-ecology-plan.md`
- Creature Behavior 계획: `docs/plans/office-eden-creature-behavior-plan.md`
