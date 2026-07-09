# Office Eden Deep Ecology 적용 계획

## 목표

현재 MVP를 무작위 점 시뮬레이션에서 예측 불가능한 종족 생태계로 확장한다. 핵심 축은 종족 성격, Lead Node, 돌연변이, trait 강화/약화/융화/오염, 영토, 점령/약탈/흡수/동맹, Tauri 작은 위젯 앱화다.

## 구현 결과

- `SpeciesProfile` 8종을 추가했다.
- 각 종족은 먹이 선호, 섹터 선호, 이동 성향, 사회 성향, 충돌 성향, 돌연변이 성향을 가진다.
- Cluster에 `speciesId`, `leadNodeId`, `traitStates`, `variantLineages`, `relations`, `speciesMomentum`, `territoryIds`를 추가했다.
- Lead Score는 age, energy, generation, 자식 수, 위기 생존, 점령/흡수/동맹 성과를 반영한다.
- variant Lead Node가 등장하면 assimilation wave로 종족 일부가 동화된다.
- Trait은 `level`, `xp`, `stability`, `source`, `lineage`, `contamination`, `dormant`를 가진다.
- 점령/약탈/흡수/동맹은 territory/raid/absorbed/allied/hybrid trait을 강화하거나 contamination을 만든다.
- 돌연변이는 spontaneous, resource-induced, sector-induced, leader-induced, absorption-induced, alliance-induced, crisis-induced로 발생한다.
- Variant Node가 퍼지면 `VariantLineage`로 기록된다.
- `WorldState.territories`와 `Sector.territoryId`를 추가했다.
- 밀도, Lead Node 체류, resource 소비, 방어 성공, 동맹 안정성 조건으로 territory claim이 생성된다.
- 영토 level이 오르면 resource garden, defense, recovery, nursery, watchline, archive cache, mutation site 효과가 생긴다.
- contested sector에서는 boundary pressure와 claim/방어/약탈 이벤트가 발생한다.
- resource 선택은 거리, 먹이 선호, signal radius, 영토 소유권, enemy pressure, Lead influence scoring을 반영한다.
- Node 간 상호작용은 회피, 약탈, 흡수, 동맹, 점령 압박으로 분기한다.
- Canvas는 영토를 낮은 채도 sector tint로 표시한다.
- `Cluster Signals`는 Lead Node, 대표 trait, territory status, variant status를 짧게 표시한다.
- Tauri v2 설정을 추가해 기본 `320x520` 위젯 창으로 실행할 수 있게 했다.

## 주요 모듈

- `src/simulation/species.ts`
- `src/simulation/mutation.ts`
- `src/simulation/leadership.ts`
- `src/simulation/traits.ts`
- `src/simulation/territory.ts`
- `src/simulation/interaction.ts`
- `src/simulation/movement.ts`
- `src/simulation/resourceEcology.ts`
- `src/simulation/runtime.ts`

## 검증

- Lead Node 선출과 승계 경로 테스트
- variant Lead assimilation wave 테스트
- resource affinity scoring 테스트
- territory claim 테스트
- hybrid trait fusion 테스트
- maxNodes, Canvas, Dashboard/Mini Widget 회귀 확인
- `npm test -- --run`, `npm run build`, `npm run lint` 통과
- 인앱 브라우저에서 canvas, Cluster Signals, Activity Log, console error 0개 확인

## 남은 환경 이슈

Tauri 설정은 추가되었지만 현재 로컬 환경에는 Rust/Cargo가 없어 `npm run tauri:dev` 실행이 `cargo metadata` 단계에서 실패한다. Rust/Cargo 설치 후 실제 위젯 창을 확인해야 한다.
