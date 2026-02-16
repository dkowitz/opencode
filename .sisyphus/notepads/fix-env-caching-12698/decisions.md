# Decisions: fix-env-caching-12698

## Architectural Choices

### Conditional Caching Approach

- **Production mode** (no `OPENCODE_TEST_HOME`): Bypass cache, read `process.env` directly
- **Test mode** (`OPENCODE_TEST_HOME` set): Use snapshot via `Instance.state()` for isolation
- **Rationale**: Fixes bug while maintaining test isolation

### Env.set() Sync Behavior

- In production mode: `Env.set()` MUST sync to `process.env`
- **Rationale**: External SDK compatibility (e.g., AWS SDK reads process.env)

### Migration Atomicity

- All 22 files in SINGLE commit
- **Rationale**: Avoid inconsistency during migration period

### Exclusion Documentation

- Add comments to `flag/flag.ts` and `global/index.ts` explaining WHY excluded
- **Rationale**: Prevent future "cleanup" PRs that break intentional behavior
