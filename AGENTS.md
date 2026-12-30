# AGENTS.md

VizBeat 모노레포 에이전트 규칙입니다. 구조와 기본 명령은 [README.md](README.md)와 각 `package.json`을 따릅니다.

## 경계
- `main`에 직접 커밋·푸시하거나 공유 브랜치를 force-push하지 않는다.
- PR·이슈 생성, 머지, 종료는 명시적으로 요청받은 경우에만 수행한다.
- 새 lint 위반을 피하려고 `apps/web/oxlint-suppressions.json`을 늘리지 않는다(기존 항목 수정 후 축소만 허용).
- 생성 파일(`apps/web/src/routeTree.gen.ts`)과 시크릿(`.dev.vars`, `.env*`)을 직접 편집·커밋하지 않는다.

## 저장소 특이사항
- `apps/web/src/pages/stage/constants/models.ts`에서 `three` 의존 모듈을 import하지 않는다(라우트 loader에 포함되어 초기 번들이 커짐).
- `pnpm dev`는 로컬 D1 마이그레이션·시드(`db:setup:local`)를 자동 실행한다.
- `apps/web`, `apps/api`, `apps/server`는 각각 독립 워크플로우로 검증된다(`.github/workflows/`).

## 작업별 문서 (필요할 때만 읽기)
- PR 생성·수정 시: `.github/PULL_REQUEST_TEMPLATE.md`와 `.claude/skills/pr/SKILL.md`를 따른다.
