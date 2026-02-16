# Fix Env.all() Caching + Full process.env Migration (#12698)

## TL;DR

> **Quick Summary**: Fix `Env.all()` snapshot caching that prevents detection of environment variables set after OpenCode initialization. Then migrate ALL direct `process.env` calls to use the `Env` namespace for consistency. Create branch, commit, and PR.
>
> **Deliverables**:
>
> - Modified `packages/opencode/src/env/index.ts` with conditional caching
> - New test file `packages/opencode/test/env/env.test.ts`
> - Migrated 19 files from `process.env` to `Env.get()`/`Env.set()`
> - Branch `fix-env-caching-12698` with atomic commit
> - PR linking to issue #12698
>
> **Estimated Effort**: Medium
> **Parallel Execution**: YES - 2 waves (Task 1-2 sequential, then Tasks 3-6 can batch migrate)
> **Critical Path**: Task 1 → Task 2 → Task 3 → Task 4 → Task 5 → Task 6

---

## Context

### Original Request

Fix GitHub issue #12698: `Env.all()` caches `process.env` snapshot, preventing detection of env vars set after initialization. This breaks plugins like `oh-my-opencode` that set env vars dynamically. Additionally, migrate ALL direct `process.env` calls to use the `Env` namespace for consistency, then create a PR.

### Interview Summary

**Key Discussions**:

- **Approach**: Snapshot in test mode only (for isolation), direct `process.env` access in production
- **Sync behavior**: `Env.set()` and `Env.remove()` must sync to `process.env` in production mode
- **Scope**: Migrate ALL direct `process.env` reads/writes except explicit exclusions
- **Exclusions confirmed**:
  - `flag/flag.ts`: Static exports intentionally cached at module load
  - `global/index.ts`: Bootstrap path needs `process.env.OPENCODE_TEST_HOME` before Env initialized
  - All `...process.env` spreads: Subprocess passthrough

**Research Findings**:

- 103 total `process.env` usages in 31 files
- ~45 direct reads in 18 files → migrate to `Env.get()`
- ~6 direct writes in 4 files → migrate to `Env.set()`
- ~34 subprocess spreads → KEEP as-is
- ~13 flag/flag.ts static exports → KEEP as-is
- ~1 global/index.ts bootstrap → KEEP as-is

### Metis Review

**Identified Gaps** (addressed):

- **Circular dependency risk**: `global/index.ts` exempt from migration (confirmed)
- **External SDK compatibility**: `Env.set()` must sync to `process.env` (confirmed)
- **Migration atomicity**: All files in single commit to avoid inconsistency
- **Exclusion documentation**: Add comments explaining WHY exemptions exist

---

## Work Objectives

### Core Objective

Fix `Env` namespace to detect environment variables set after initialization while maintaining test isolation, then migrate all direct `process.env` usages to use the `Env` namespace.

### Concrete Deliverables

- `packages/opencode/src/env/index.ts` - Modified with conditional behavior
- `packages/opencode/test/env/env.test.ts` - New test file covering both modes
- 19 files migrated from `process.env` to `Env.get()`/`Env.set()`
- Exclusion comments in `flag/flag.ts` and `global/index.ts`
- Branch `fix-env-caching-12698`
- PR with title `fix(opencode): bypass Env cache in production and migrate process.env usages`

### Definition of Done

- [x] `bun test test/env/env.test.ts` passes
- [x] `bun test` passes (full suite, no regressions)
- [x] `bun run typecheck` passes
- [x] Zero `process.env` reads/writes outside exclusions (verified by grep)
- [x] PR created and linked to #12698

### Must Have

- Production mode reads `process.env` directly (bypasses caching)
- Test mode uses snapshot (existing behavior for isolation)
- `Env.get()` and `Env.all()` use same data source
- `Env.set()` and `Env.remove()` update `process.env` in production mode
- Tests for both modes
- All 19 files migrated atomically
- Exclusion comments for `flag/flag.ts` and `global/index.ts`

### Must NOT Have (Guardrails)

- DO NOT modify `Instance.state()` or `State` module
- DO NOT change test infrastructure (`preload.ts`)
- DO NOT migrate `flag/flag.ts` - static exports are intentional
- DO NOT migrate `global/index.ts:17` - bootstrap dependency
- DO NOT migrate `...process.env` spreads - subprocess passthrough
- DO NOT add new environment variables
- DO NOT add error handling/try-catch beyond what's needed
- DO NOT add JSDoc comments (not the codebase style)
- DO NOT create utility functions - keep logic inline
- DO NOT add logging statements
- DO NOT add type annotations where inference works

---

## Verification Strategy

> **UNIVERSAL RULE: ZERO HUMAN INTERVENTION**
>
> ALL tasks in this plan MUST be verifiable WITHOUT any human action.

### Test Decision

- **Infrastructure exists**: YES (bun test)
- **Automated tests**: YES (tests-after)
- **Framework**: bun test

### Agent-Executed QA Scenarios (MANDATORY — ALL tasks)

**Verification Tool by Deliverable Type:**

| Type             | Tool            | How Agent Verifies                     |
| ---------------- | --------------- | -------------------------------------- |
| **Code change**  | Bash (bun test) | Run tests, verify pass                 |
| **Regression**   | Bash (bun test) | Run existing tests, verify no breakage |
| **Completeness** | Bash (grep)     | Verify no remaining process.env usages |
| **PR**           | Bash (gh)       | Create PR, verify URL returned         |

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Sequential - Core Fix):
├── Task 1: Modify Env namespace (no dependencies)
└── Task 2: Create Env tests (depends: 1)

Wave 2 (Parallelizable - Migration):
├── Task 3: Migrate CLI files (depends: 2)
├── Task 4: Migrate core files (depends: 2)
└── Task 5: Migrate util/share files (depends: 2)

Wave 3 (Sequential - Finalization):
└── Task 6: Create branch, commit, PR (depends: 3, 4, 5)
```

### Dependency Matrix

| Task | Depends On | Blocks | Can Parallelize With |
| ---- | ---------- | ------ | -------------------- |
| 1    | None       | 2      | None                 |
| 2    | 1          | 3,4,5  | None                 |
| 3    | 2          | 6      | 4, 5                 |
| 4    | 2          | 6      | 3, 5                 |
| 5    | 2          | 6      | 3, 4                 |
| 6    | 3,4,5      | None   | None (final)         |

### Agent Dispatch Summary

| Wave | Tasks   | Recommended Agents                                                        |
| ---- | ------- | ------------------------------------------------------------------------- |
| 1    | 1, 2    | task(category="quick", load_skills=[], ...)                               |
| 2    | 3, 4, 5 | task(category="quick", load_skills=[], run_in_background=true) - parallel |
| 3    | 6       | task(category="quick", load_skills=["git-master"], ...)                   |

---

## TODOs

- [x] 1. Modify Env namespace to conditionally bypass caching

  **What to do**:
  - Check `process.env.OPENCODE_TEST_HOME` at call time (not module load)
  - In production mode (no `OPENCODE_TEST_HOME`):
    - `Env.all()` returns `process.env` directly (no caching)
    - `Env.get(key)` returns `process.env[key]` directly
    - `Env.set(key, value)` sets `process.env[key] = value`
    - `Env.remove(key)` does `delete process.env[key]`
  - In test mode (`OPENCODE_TEST_HOME` is set):
    - Keep existing snapshot behavior via `Instance.state()`
    - `Env.set()` and `Env.remove()` only modify snapshot (current behavior)
  - Follow existing codebase style (no JSDoc, no extra types, use inference)

  **Must NOT do**:
  - Modify `Instance.state()` or `State` module
  - Add try/catch blocks
  - Add logging
  - Add JSDoc comments
  - Create utility functions

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Single file modification, clear implementation path
  - **Skills**: `[]`
    - No special skills needed - straightforward TypeScript edit

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Wave 1 (first task)
  - **Blocks**: Task 2
  - **Blocked By**: None (can start immediately)

  **References** (CRITICAL - Be Exhaustive):

  **Pattern References** (existing code to follow):
  - `packages/opencode/src/env/index.ts:1-28` - Current Env implementation to modify
  - `packages/opencode/src/global/index.ts:17` - Pattern for `OPENCODE_TEST_HOME` detection (`process.env["OPENCODE_TEST_HOME"]`)
  - `packages/opencode/src/project/instance.ts:66-67` - `Instance.state()` API reference

  **Test References** (understand test setup):
  - `packages/opencode/test/preload.ts:18` - Where `OPENCODE_TEST_HOME` is set in tests

  **Implementation Pattern**:

  ```typescript
  // Conceptual approach - check at call time
  export namespace Env {
    const state = Instance.state(() => {
      return { ...process.env } as Record<string, string | undefined>
    })

    function isTestMode() {
      return !!process.env.OPENCODE_TEST_HOME
    }

    export function get(key: string) {
      if (!isTestMode()) return process.env[key]
      return state()[key]
    }

    export function all() {
      if (!isTestMode()) return process.env as Record<string, string | undefined>
      return state()
    }

    export function set(key: string, value: string) {
      if (!isTestMode()) {
        process.env[key] = value
        return
      }
      state()[key] = value
    }

    export function remove(key: string) {
      if (!isTestMode()) {
        delete process.env[key]
        return
      }
      delete state()[key]
    }
  }
  ```

  **Acceptance Criteria**:

  **Agent-Executed QA Scenarios:**

  ```
  Scenario: Code compiles without type errors
    Tool: Bash (bun)
    Preconditions: Working directory is packages/opencode
    Steps:
      1. Run: bun run typecheck
      2. Assert: Exit code is 0
      3. Assert: No "error" in output
    Expected Result: Type checking passes
    Evidence: Command output captured

  Scenario: File structure matches expected pattern
    Tool: Bash (grep)
    Preconditions: File has been modified
    Steps:
      1. Run: grep -c "OPENCODE_TEST_HOME" packages/opencode/src/env/index.ts
      2. Assert: Count >= 1 (test mode detection present)
      3. Run: grep -c "process.env\[" packages/opencode/src/env/index.ts
      4. Assert: Count >= 4 (direct access in production path)
    Expected Result: Implementation follows required pattern
    Evidence: grep output captured
  ```

  **Commit**: NO (will be committed with all changes in Task 6)

---

- [x] 2. Create comprehensive tests for Env namespace

  **What to do**:
  - Create new test file `packages/opencode/test/env/env.test.ts`
  - Test 1: Production mode detects env vars set after init
  - Test 2: Test mode isolates env vars (snapshot behavior)
  - Test 3: `Env.set()` updates `process.env` in production mode
  - Test 4: `Env.remove()` deletes from `process.env` in production mode
  - Test 5: `Env.get()` consistency with `Env.all()`
  - Use `describe`/`it`/`expect` from `bun:test`
  - Follow existing test patterns in the codebase
  - To test production mode: temporarily save/delete/restore `OPENCODE_TEST_HOME`

  **Must NOT do**:
  - Use mocks (codebase style avoids mocks)
  - Duplicate implementation logic into tests
  - Add excessive comments

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Test file creation with clear test cases
  - **Skills**: `[]`
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Wave 1 (depends on Task 1)
  - **Blocks**: Tasks 3, 4, 5
  - **Blocked By**: Task 1

  **References** (CRITICAL - Be Exhaustive):

  **Pattern References** (test patterns to follow):
  - `packages/opencode/test/provider/provider.test.ts` - Test structure and patterns
  - `packages/opencode/test/preload.ts` - Test environment setup (OPENCODE_TEST_HOME)
  - `packages/opencode/test/util/format.test.ts` - Simple test file example

  **API/Type References**:
  - `packages/opencode/src/env/index.ts` - Env API being tested

  **Test Structure Pattern**:

  ```typescript
  import { describe, it, expect, beforeEach, afterEach } from "bun:test"
  import { Env } from "../../src/env"
  // Note: preload.ts sets OPENCODE_TEST_HOME, so default is test mode

  describe("Env", () => {
    describe("test mode (with OPENCODE_TEST_HOME)", () => {
      it("uses snapshot isolation", () => {
        // Tests for isolation behavior - OPENCODE_TEST_HOME already set
      })
    })

    describe("production mode (without OPENCODE_TEST_HOME)", () => {
      const originalTestHome = process.env.OPENCODE_TEST_HOME

      beforeEach(() => {
        delete process.env.OPENCODE_TEST_HOME
      })

      afterEach(() => {
        if (originalTestHome) process.env.OPENCODE_TEST_HOME = originalTestHome
      })

      it("reads fresh from process.env", () => {
        // Test live process.env behavior
      })
    })
  })
  ```

  **Acceptance Criteria**:

  **Agent-Executed QA Scenarios:**

  ```
  Scenario: All Env tests pass
    Tool: Bash (bun test)
    Preconditions: Test file exists at packages/opencode/test/env/env.test.ts
    Steps:
      1. Run: bun test test/env/env.test.ts
      2. Assert: Exit code is 0
      3. Assert: Output shows all tests passing (no failures)
    Expected Result: All tests pass
    Evidence: Test output captured

  Scenario: Test file has correct structure
    Tool: Bash (grep)
    Preconditions: Test file exists
    Steps:
      1. Run: grep -c "describe\|it\|expect" packages/opencode/test/env/env.test.ts
      2. Assert: Count >= 10 (multiple test cases)
      3. Run: grep "OPENCODE_TEST_HOME" packages/opencode/test/env/env.test.ts
      4. Assert: Pattern found (tests both modes)
    Expected Result: Test file has comprehensive coverage
    Evidence: grep output captured
  ```

  **Commit**: NO (will be committed with all changes in Task 6)

---

- [x] 3. Migrate CLI command files from process.env to Env namespace

  **What to do**:
  Migrate the following 9 CLI files:

  | File                            | Changes                                                 |
  | ------------------------------- | ------------------------------------------------------- |
  | `cli/cmd/acp.ts`                | 1 write: `OPENCODE_CLIENT` → `Env.set()`                |
  | `cli/cmd/auth.ts`               | 1 read: dynamic `envVar` → `Env.get()`                  |
  | `cli/cmd/github.ts`             | 8 reads: `GITHUB_*`, `MODEL`, etc → `Env.get()`         |
  | `cli/cmd/uninstall.ts`          | 2 reads: `SHELL`, `XDG_CONFIG_HOME` → `Env.get()`       |
  | `cli/cmd/tui/attach.ts`         | 1 read: `OPENCODE_SERVER_PASSWORD` → `Env.get()`        |
  | `cli/cmd/tui/thread.ts`         | 1 read: `PWD` → `Env.get()`                             |
  | `cli/cmd/tui/context/route.tsx` | 2 reads: `OPENCODE_ROUTE` → `Env.get()`                 |
  | `cli/cmd/tui/util/clipboard.ts` | 3 reads: `TMUX`, `STY`, `WAYLAND_DISPLAY` → `Env.get()` |
  | `cli/cmd/tui/util/editor.ts`    | 2 reads: `VISUAL`, `EDITOR` → `Env.get()`               |
  - Add `import { Env } from "../../env"` (or appropriate relative path) where needed
  - Replace `process.env["KEY"]` or `process.env.KEY` with `Env.get("KEY")`
  - Replace `process.env.KEY = value` with `Env.set("KEY", value)`

  **Must NOT do**:
  - Migrate `...process.env` spreads (these are subprocess passthrough)
  - Add error handling
  - Change logic beyond the migration

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Mechanical find-and-replace in multiple files
  - **Skills**: `[]`
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 4, 5)
  - **Blocks**: Task 6
  - **Blocked By**: Task 2

  **References** (CRITICAL - Be Exhaustive):

  **Files to modify with line numbers**:
  - `packages/opencode/src/cli/cmd/acp.ts:23` - `process.env.OPENCODE_CLIENT = "sdk"`
  - `packages/opencode/src/cli/cmd/auth.ts:195` - `process.env[envVar]`
  - `packages/opencode/src/cli/cmd/github.ts:484,644,655,661,669,677,712,727` - Multiple reads
  - `packages/opencode/src/cli/cmd/uninstall.ts:238,240` - `SHELL`, `XDG_CONFIG_HOME`
  - `packages/opencode/src/cli/cmd/tui/attach.ts:40` - `OPENCODE_SERVER_PASSWORD`
  - `packages/opencode/src/cli/cmd/tui/thread.ts:86` - `PWD`
  - `packages/opencode/src/cli/cmd/tui/context/route.tsx:22,23` - `OPENCODE_ROUTE`
  - `packages/opencode/src/cli/cmd/tui/util/clipboard.ts:17,87` - `TMUX`, `STY`, `WAYLAND_DISPLAY`
  - `packages/opencode/src/cli/cmd/tui/util/editor.ts:9` - `VISUAL`, `EDITOR`

  **Import pattern**:
  - `import { Env } from "../../env"` - adjust path based on file depth

  **Acceptance Criteria**:

  **Agent-Executed QA Scenarios:**

  ```
  Scenario: No direct process.env reads in CLI files (except spreads)
    Tool: Bash (grep)
    Preconditions: Migration complete
    Steps:
      1. Run: grep -r "process\.env\[" packages/opencode/src/cli --include="*.ts" --include="*.tsx" | grep -v "\.\.\.process\.env" | wc -l
      2. Assert: Output is 0
      3. Run: grep -r "process\.env\." packages/opencode/src/cli --include="*.ts" --include="*.tsx" | grep -v "\.\.\.process\.env" | wc -l
      4. Assert: Output is 0
    Expected Result: All direct process.env access migrated
    Evidence: grep output captured

  Scenario: Env import added where needed
    Tool: Bash (grep)
    Preconditions: Migration complete
    Steps:
      1. Run: grep -l "Env.get\|Env.set" packages/opencode/src/cli/cmd/*.ts packages/opencode/src/cli/cmd/tui/*.ts packages/opencode/src/cli/cmd/tui/*/*.ts packages/opencode/src/cli/cmd/tui/*/*.tsx 2>/dev/null | xargs grep "import.*Env" | wc -l
      2. Assert: Count >= 9 (all migrated files have import)
    Expected Result: All files have Env import
    Evidence: grep output captured

  Scenario: Type checking passes after migration
    Tool: Bash (bun)
    Preconditions: Migration complete
    Steps:
      1. Run: bun run typecheck
      2. Assert: Exit code is 0
    Expected Result: No type errors introduced
    Evidence: Command output captured
  ```

  **Commit**: NO (will be committed with all changes in Task 6)

---

- [x] 4. Migrate core files from process.env to Env namespace

  **What to do**:
  Migrate the following 6 core files:

  | File                   | Changes                                                                 |
  | ---------------------- | ----------------------------------------------------------------------- |
  | `index.ts`             | 2 writes: `AGENT`, `OPENCODE` → `Env.set()`                             |
  | `config/config.ts`     | 3 reads + 1 write: `ProgramData`, etc → `Env.get()`/`Env.set()`         |
  | `ide/index.ts`         | 4 reads: `TERM_PROGRAM`, `GIT_ASKPASS`, `OPENCODE_CALLER` → `Env.get()` |
  | `provider/provider.ts` | 4 reads + 2 writes + remove 2 TODOs → `Env.get()`/`Env.set()`           |
  | `lsp/server.ts`        | 11 reads: `PATH`, `VIRTUAL_ENV`, etc → `Env.get()` (keep ~22 spreads)   |
  | `shell/shell.ts`       | 3 reads: `COMSPEC`, `SHELL` → `Env.get()`                               |
  - Add `import { Env } from "./env"` (or appropriate relative path) where needed
  - Replace `process.env["KEY"]` or `process.env.KEY` with `Env.get("KEY")`
  - Replace `process.env.KEY = value` with `Env.set("KEY", value)`
  - In `provider/provider.ts`: Remove the 2 TODO comments about Env.set() shallow copy (lines ~200-201, ~385-386)

  **Must NOT do**:
  - Migrate `...process.env` spreads in `lsp/server.ts` (22 subprocess passthrough)
  - Modify `Instance.state()` or `State` module
  - Add error handling

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Mechanical find-and-replace
  - **Skills**: `[]`
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 3, 5)
  - **Blocks**: Task 6
  - **Blocked By**: Task 2

  **References** (CRITICAL - Be Exhaustive):

  **Files to modify with line numbers**:
  - `packages/opencode/src/index.ts:70,71` - `AGENT`, `OPENCODE` writes
  - `packages/opencode/src/config/config.ts:47,53,81,1239` - `ProgramData`, dynamic reads/writes
  - `packages/opencode/src/ide/index.ts:38,39,48` - `TERM_PROGRAM`, `GIT_ASKPASS`, `OPENCODE_CALLER`
  - `packages/opencode/src/provider/provider.ts:200-210,385-395` - AWS/AICORE tokens + TODOs
  - `packages/opencode/src/lsp/server.ts:368,406,462,531,627,739,779,1384,1652,1742,1941` - PATH, VIRTUAL_ENV reads
  - `packages/opencode/src/shell/shell.ts:48,57,63` - `COMSPEC`, `SHELL`

  **Special handling for provider.ts**:

  ```typescript
  // BEFORE (lines ~202-210):
  // TODO use Env.set - but it makes a shallow copy of process.env at startup
  const awsBearerToken = iife(() => {
    const envToken = process.env.AWS_BEARER_TOKEN_BEDROCK
    if (envToken) return envToken
    if (auth?.type === "api") {
      process.env.AWS_BEARER_TOKEN_BEDROCK = auth.key
      return auth.key
    }
    return undefined
  })

  // AFTER:
  const awsBearerToken = iife(() => {
    const envToken = Env.get("AWS_BEARER_TOKEN_BEDROCK")
    if (envToken) return envToken
    if (auth?.type === "api") {
      Env.set("AWS_BEARER_TOKEN_BEDROCK", auth.key)
      return auth.key
    }
    return undefined
  })
  ```

  **Acceptance Criteria**:

  **Agent-Executed QA Scenarios:**

  ```
  Scenario: No direct process.env in core files (except spreads)
    Tool: Bash (grep)
    Preconditions: Migration complete
    Steps:
      1. Run: grep -E "process\.env\[|process\.env\." packages/opencode/src/index.ts packages/opencode/src/config/config.ts packages/opencode/src/ide/index.ts packages/opencode/src/provider/provider.ts packages/opencode/src/shell/shell.ts 2>/dev/null | grep -v "\.\.\.process\.env" | wc -l
      2. Assert: Output is 0
    Expected Result: All direct process.env access migrated
    Evidence: grep output captured

  Scenario: lsp/server.ts only has spreads remaining
    Tool: Bash (grep)
    Preconditions: Migration complete
    Steps:
      1. Run: grep "process\.env" packages/opencode/src/lsp/server.ts | grep -v "\.\.\.process\.env" | wc -l
      2. Assert: Output is 0
    Expected Result: Only subprocess spreads remain
    Evidence: grep output captured

  Scenario: provider.ts TODOs removed
    Tool: Bash (grep)
    Preconditions: Migration complete
    Steps:
      1. Run: grep -c "TODO.*Env.set\|TODO.*shallow" packages/opencode/src/provider/provider.ts
      2. Assert: Output is 0 or exit code 1
    Expected Result: No TODO comments about Env.set shallow copy
    Evidence: grep output captured

  Scenario: Provider tests still pass
    Tool: Bash (bun test)
    Preconditions: Migration complete
    Steps:
      1. Run: bun test test/provider/
      2. Assert: Exit code is 0
    Expected Result: No regressions in provider tests
    Evidence: Test output captured
  ```

  **Commit**: NO (will be committed with all changes in Task 6)

---

- [x] 5. Migrate util/share files and add exclusion comments

  **What to do**:
  Migrate the following 3 files:

  | File                  | Changes                                                                                  |
  | --------------------- | ---------------------------------------------------------------------------------------- |
  | `share/share.ts`      | 3 reads: `OPENCODE_API`, `OPENCODE_DISABLE_SHARE` → `Env.get()`                          |
  | `share/share-next.ts` | 2 reads: `OPENCODE_DISABLE_SHARE` → `Env.get()`                                          |
  | `util/proxied.ts`     | 4 reads (1 line): `HTTP_PROXY`, `HTTPS_PROXY`, `http_proxy`, `https_proxy` → `Env.get()` |

  Then add exclusion comments to:

  | File              | Comment                                                                      |
  | ----------------- | ---------------------------------------------------------------------------- |
  | `flag/flag.ts`    | Add comment at top explaining static exports use `process.env` intentionally |
  | `global/index.ts` | Add comment at line 17 explaining bootstrap dependency                       |

  **Must NOT do**:
  - Migrate `flag/flag.ts` - static exports are intentional
  - Migrate `global/index.ts:17` - bootstrap dependency
  - Add excessive documentation

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Small set of files + 2 comment additions
  - **Skills**: `[]`
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 3, 4)
  - **Blocks**: Task 6
  - **Blocked By**: Task 2

  **References** (CRITICAL - Be Exhaustive):

  **Files to modify**:
  - `packages/opencode/src/share/share.ts:70,73` - `OPENCODE_API`, `OPENCODE_DISABLE_SHARE`
  - `packages/opencode/src/share/share-next.ts:18` - `OPENCODE_DISABLE_SHARE`
  - `packages/opencode/src/util/proxied.ts:2` - 4 proxy env vars in one line

  **Exclusion comment patterns**:

  ```typescript
  // flag/flag.ts - add at top (after imports, before first export):
  // NOTE: These flags intentionally use process.env directly.
  // They are read once at module load time and cached as static exports.
  // Do NOT migrate to Env.get() - that would break the intentional caching behavior.

  // global/index.ts - add above line 17:
  // NOTE: Direct process.env access required - bootstrapping occurs before Env namespace is initialized
  ```

  **Acceptance Criteria**:

  **Agent-Executed QA Scenarios:**

  ```
  Scenario: No direct process.env in util/share files
    Tool: Bash (grep)
    Preconditions: Migration complete
    Steps:
      1. Run: grep -E "process\.env\[|process\.env\." packages/opencode/src/share/*.ts packages/opencode/src/util/proxied.ts 2>/dev/null | wc -l
      2. Assert: Output is 0
    Expected Result: All direct process.env access migrated
    Evidence: grep output captured

  Scenario: Exclusion comment exists in flag/flag.ts
    Tool: Bash (grep)
    Preconditions: Comment added
    Steps:
      1. Run: grep -c "intentionally use process.env\|Do NOT migrate" packages/opencode/src/flag/flag.ts
      2. Assert: Count >= 1
    Expected Result: Exclusion comment present
    Evidence: grep output captured

  Scenario: Exclusion comment exists in global/index.ts
    Tool: Bash (grep)
    Preconditions: Comment added
    Steps:
      1. Run: grep -c "bootstrapping occurs before Env" packages/opencode/src/global/index.ts
      2. Assert: Count >= 1
    Expected Result: Exclusion comment present
    Evidence: grep output captured
  ```

  **Commit**: NO (will be committed with all changes in Task 6)

---

- [x] 6. Create branch, commit all changes, and open PR

  **What to do**:
  1. Verify ALL process.env migration is complete (grep validation)
  2. Run full test suite to ensure no regressions
  3. Create branch `fix-env-caching-12698`
  4. Stage all modified files
  5. Commit with message following conventional commit format
  6. Push branch
  7. Create PR using `gh pr create`

  **Commit message**:

  ```
  fix(opencode): bypass Env cache in production to detect late-set env vars

  - Env.get/all/set/remove now read/write process.env directly in production mode
  - Test mode (OPENCODE_TEST_HOME set) still uses snapshot for isolation
  - Migrated all direct process.env usages to Env namespace
  - Added tests for both production and test mode behavior

  Fixes #12698
  ```

  **PR body template**:

  ```markdown
  ## Summary

  - Fixes Env.all() caching that prevented detection of env vars set after initialization
  - Migrates all direct process.env usages to Env namespace for consistency

  ## Changes

  - **env/index.ts**: Conditional caching - bypasses cache in production mode
  - **19 files migrated**: All process.env reads → Env.get(), writes → Env.set()
  - **Exclusions documented**: flag/flag.ts (static exports), global/index.ts (bootstrap)
  - **New tests**: test/env/env.test.ts covers both modes

  ## Verification

  - `bun test` passes
  - `bun run typecheck` passes
  - grep confirms no remaining process.env outside exclusions

  Fixes #12698
  ```

  **Must NOT do**:
  - Push to main/dev directly
  - Use `--force` push
  - Skip verification steps

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Git operations with clear steps
  - **Skills**: `["git-master"]`
    - Git-master skill for proper commit/branch/PR workflow

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Wave 3 (final task)
  - **Blocks**: None (final)
  - **Blocked By**: Tasks 3, 4, 5

  **References** (CRITICAL - Be Exhaustive):

  **Files to include in commit**:
  - `packages/opencode/src/env/index.ts`
  - `packages/opencode/test/env/env.test.ts`
  - `packages/opencode/src/cli/cmd/acp.ts`
  - `packages/opencode/src/cli/cmd/auth.ts`
  - `packages/opencode/src/cli/cmd/github.ts`
  - `packages/opencode/src/cli/cmd/uninstall.ts`
  - `packages/opencode/src/cli/cmd/tui/attach.ts`
  - `packages/opencode/src/cli/cmd/tui/thread.ts`
  - `packages/opencode/src/cli/cmd/tui/context/route.tsx`
  - `packages/opencode/src/cli/cmd/tui/util/clipboard.ts`
  - `packages/opencode/src/cli/cmd/tui/util/editor.ts`
  - `packages/opencode/src/index.ts`
  - `packages/opencode/src/config/config.ts`
  - `packages/opencode/src/ide/index.ts`
  - `packages/opencode/src/provider/provider.ts`
  - `packages/opencode/src/lsp/server.ts`
  - `packages/opencode/src/shell/shell.ts`
  - `packages/opencode/src/share/share.ts`
  - `packages/opencode/src/share/share-next.ts`
  - `packages/opencode/src/util/proxied.ts`
  - `packages/opencode/src/flag/flag.ts` (comment only)
  - `packages/opencode/src/global/index.ts` (comment only)

  **CONTRIBUTING.md requirements**:
  - Issue first policy: ✅ We have #12698
  - PR title format: `fix(opencode): bypass Env cache in production to detect late-set env vars`
  - Link issue: `Fixes #12698`

  **Acceptance Criteria**:

  **Agent-Executed QA Scenarios:**

  ```
  Scenario: Full migration verification (zero remaining direct access)
    Tool: Bash (grep)
    Preconditions: All migration tasks complete
    Steps:
      1. Run: grep -r "process\.env\[" packages/opencode/src --include="*.ts" --include="*.tsx" | grep -v "flag/flag.ts" | grep -v "global/index.ts" | grep -v "env/index.ts" | grep -v "\.\.\.process\.env" | wc -l
      2. Assert: Output is 0
      3. Run: grep -r "process\.env\." packages/opencode/src --include="*.ts" --include="*.tsx" | grep -v "flag/flag.ts" | grep -v "global/index.ts" | grep -v "env/index.ts" | grep -v "\.\.\.process\.env" | wc -l
      4. Assert: Output is 0
    Expected Result: Zero remaining direct process.env access outside exclusions
    Evidence: grep output captured

  Scenario: Full test suite passes
    Tool: Bash (bun test)
    Preconditions: All tasks complete
    Steps:
      1. Run: bun test
      2. Assert: Exit code is 0
      3. Assert: No "FAIL" in output
    Expected Result: All tests pass
    Evidence: Test output captured

  Scenario: Type checking passes
    Tool: Bash (bun)
    Preconditions: All tasks complete
    Steps:
      1. Run: bun run typecheck
      2. Assert: Exit code is 0
    Expected Result: No type errors
    Evidence: Command output captured

  Scenario: Branch created and pushed
    Tool: Bash (git)
    Preconditions: All verification passed
    Steps:
      1. Run: git checkout -b fix-env-caching-12698
      2. Assert: Exit code is 0
      3. Run: git add -A
      4. Run: git commit -m "fix(opencode): bypass Env cache in production to detect late-set env vars..."
      5. Assert: Exit code is 0
      6. Run: git push -u origin fix-env-caching-12698
      7. Assert: Exit code is 0
    Expected Result: Branch created and pushed
    Evidence: git output captured

  Scenario: PR created successfully
    Tool: Bash (gh)
    Preconditions: Branch pushed
    Steps:
      1. Run: gh pr create --title "fix(opencode): bypass Env cache in production to detect late-set env vars" --body "..."
      2. Assert: Exit code is 0
      3. Assert: Output contains PR URL
    Expected Result: PR created and URL returned
    Evidence: PR URL captured
  ```

  **Commit**: YES (this task IS the commit)
  - Message: `fix(opencode): bypass Env cache in production to detect late-set env vars`
  - Files: All 22 files listed above
  - Pre-commit: `bun test && bun run typecheck`

---

## Commit Strategy

| After Task | Message                                                                     | Files        | Verification                    |
| ---------- | --------------------------------------------------------------------------- | ------------ | ------------------------------- |
| 6          | `fix(opencode): bypass Env cache in production to detect late-set env vars` | All 22 files | `bun test && bun run typecheck` |

---

## Success Criteria

### Verification Commands

```bash
# Type checking
bun run typecheck
# Expected: No errors

# New Env tests
bun test test/env/env.test.ts
# Expected: All tests pass

# Full test suite
bun test
# Expected: All tests pass

# Migration completeness - no direct process.env outside exclusions
grep -r "process\.env\[" packages/opencode/src --include="*.ts" --include="*.tsx" | \
  grep -v "flag/flag.ts" | grep -v "global/index.ts" | grep -v "env/index.ts" | \
  grep -v "\.\.\.process\.env" | wc -l
# Expected: 0

grep -r "process\.env\." packages/opencode/src --include="*.ts" --include="*.tsx" | \
  grep -v "flag/flag.ts" | grep -v "global/index.ts" | grep -v "env/index.ts" | \
  grep -v "\.\.\.process\.env" | wc -l
# Expected: 0

# PR exists
gh pr view fix-env-caching-12698
# Expected: Shows PR details
```

### Final Checklist

- [x] Production mode reads `process.env` directly
- [x] Test mode uses isolated snapshot
- [x] `Env.get()` and `Env.all()` consistent
- [x] `Env.set()` updates `process.env` in production
- [x] `Env.remove()` deletes from `process.env` in production
- [x] All new tests pass
- [x] No regressions in existing tests
- [x] No JSDoc, try/catch, or unnecessary abstractions added
- [x] 19 files migrated to Env namespace
- [x] Exclusion comments in `flag/flag.ts` and `global/index.ts`
- [x] Zero direct `process.env` outside exclusions (verified by grep)
- [x] Branch `fix-env-caching-12698` created
- [x] PR created and linked to #12698
