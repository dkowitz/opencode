# Draft: Full process.env Migration Plan

## Migration Decision

- **Strategy**: Selective migration
- **Subprocess spreads**: KEEP as `...process.env` (need full env inheritance)

## Categorization of 103 process.env Usages

### Category A: MIGRATE - Direct Reads (to Env.get())

Files with `process.env["KEY"]` or `process.env.KEY` reads:

| File                            | Lines                                           | Variables                                        | Count |
| ------------------------------- | ----------------------------------------------- | ------------------------------------------------ | ----- |
| `flag/flag.ts`                  | 2,8,9,11,15,29,31,32,51,52,55,78,89             | OPENCODE\_\* flags                               | 13    |
| `provider/provider.ts`          | 203,388,396,397                                 | AWS*BEARER_TOKEN, AICORE*\*                      | 4     |
| `global/index.ts`               | 17                                              | OPENCODE_TEST_HOME                               | 1     |
| `ide/index.ts`                  | 38,39,48                                        | TERM_PROGRAM, GIT_ASKPASS, OPENCODE_CALLER       | 3     |
| `share/share-next.ts`           | 18                                              | OPENCODE_DISABLE_SHARE                           | 1     |
| `share/share.ts`                | 70,73                                           | OPENCODE_API, OPENCODE_DISABLE_SHARE             | 2     |
| `shell/shell.ts`                | 48,57,63                                        | COMSPEC, SHELL                                   | 3     |
| `config/config.ts`              | 47,53,1239                                      | ProgramData, OPENCODE*TEST*\*, varName           | 3     |
| `util/proxied.ts`               | 2                                               | HTTP_PROXY, HTTPS_PROXY, http_proxy, https_proxy | 1     |
| `cli/cmd/uninstall.ts`          | 238,240                                         | SHELL, XDG_CONFIG_HOME                           | 2     |
| `cli/cmd/auth.ts`               | 195                                             | envVar (dynamic)                                 | 1     |
| `cli/cmd/github.ts`             | 484,644,655,661,669,677,712,727                 | GITHUB\_\*, MODEL, SHARE, PROMPT, MENTIONS       | 8     |
| `cli/cmd/tui/thread.ts`         | 86,104                                          | PWD, all env entries                             | 2     |
| `cli/cmd/tui/attach.ts`         | 40                                              | OPENCODE_SERVER_PASSWORD                         | 1     |
| `cli/cmd/tui/context/route.tsx` | 22,23                                           | OPENCODE_ROUTE                                   | 2     |
| `cli/cmd/tui/util/clipboard.ts` | 17,87                                           | TMUX, STY, WAYLAND_DISPLAY                       | 2     |
| `cli/cmd/tui/util/editor.ts`    | 9                                               | VISUAL, EDITOR                                   | 1     |
| `lsp/server.ts`                 | 368,406,462,531,627,739,779,1384,1652,1742,1941 | PATH, VIRTUAL_ENV                                | 11    |

**Subtotal: ~60 reads to migrate**

### Category B: MIGRATE - Direct Writes (to Env.set())

Files with `process.env.KEY = value` assignments:

| File                   | Lines   | Variables                                    | Count |
| ---------------------- | ------- | -------------------------------------------- | ----- |
| `index.ts`             | 70,71   | AGENT, OPENCODE                              | 2     |
| `provider/provider.ts` | 206,391 | AWS_BEARER_TOKEN_BEDROCK, AICORE_SERVICE_KEY | 2     |
| `config/config.ts`     | 81      | auth token (dynamic key)                     | 1     |
| `cli/cmd/acp.ts`       | 23      | OPENCODE_CLIENT                              | 1     |

**Subtotal: 6 writes to migrate**

### Category C: KEEP - Subprocess Spreads (...process.env)

Files with `{ ...process.env }` for child process env:

| File                    | Lines                                                                                                | Context              | Count |
| ----------------------- | ---------------------------------------------------------------------------------------------------- | -------------------- | ----- |
| `pty/index.ts`          | 108                                                                                                  | PTY spawn            | 1     |
| `snapshot/index.ts`     | 58                                                                                                   | Snapshot exec        | 1     |
| `installation/index.ts` | 136,153                                                                                              | Installation scripts | 2     |
| `mcp/index.ts`          | 417                                                                                                  | MCP server spawn     | 1     |
| `bun/registry.ts`       | 17                                                                                                   | Bun registry         | 1     |
| `bun/index.ts`          | 25                                                                                                   | Bun process          | 1     |
| `format/index.ts`       | 116                                                                                                  | Formatter exec       | 1     |
| `lsp/index.ts`          | 118                                                                                                  | LSP spawn            | 1     |
| `lsp/server.ts`         | 103,139,154,214,347,377,519,548,605,1053,1068,1100,1115,1345,1360,1524,1539,1621,1636,1840,1855,1928 | LSP servers          | 22    |
| `session/prompt.ts`     | 1533                                                                                                 | Prompt exec          | 1     |
| `tool/bash.ts`          | 171                                                                                                  | Bash tool            | 1     |

**Subtotal: ~34 spreads to KEEP**

### Category D: SPECIAL - Env.all() Replacement

One special case in `env/index.ts` line 7:

- Current: `{ ...process.env }` for snapshot
- This is the FIX target, not migration

## Migration Summary

| Category              | Action        | Count |
| --------------------- | ------------- | ----- |
| A: Direct Reads       | → `Env.get()` | ~60   |
| B: Direct Writes      | → `Env.set()` | ~6    |
| C: Subprocess Spreads | KEEP as-is    | ~34   |
| D: Env snapshot       | FIX (Task 1)  | 1     |
| **Total**             |               | 101   |

## Files to Modify (Alphabetical)

1. `cli/cmd/acp.ts` - 1 write
2. `cli/cmd/auth.ts` - 1 read
3. `cli/cmd/github.ts` - 8 reads
4. `cli/cmd/tui/attach.ts` - 1 read
5. `cli/cmd/tui/context/route.tsx` - 2 reads
6. `cli/cmd/tui/thread.ts` - 2 reads
7. `cli/cmd/tui/util/clipboard.ts` - 2 reads
8. `cli/cmd/tui/util/editor.ts` - 1 read
9. `cli/cmd/uninstall.ts` - 2 reads
10. `config/config.ts` - 3 reads + 1 write
11. `env/index.ts` - FIX (not migration)
12. `flag/flag.ts` - 13 reads (SPECIAL: module-load vs runtime)
13. `global/index.ts` - 1 read
14. `ide/index.ts` - 3 reads
15. `index.ts` - 2 writes
16. `lsp/server.ts` - 11 reads (keep 22 spreads)
17. `provider/provider.ts` - 4 reads + 2 writes
18. `share/share-next.ts` - 1 read
19. `share/share.ts` - 2 reads
20. `shell/shell.ts` - 3 reads
21. `util/proxied.ts` - 1 read (4 vars in one line)

**Total files to modify: 21 files (plus env/index.ts fix)**

## Special Considerations

### flag/flag.ts - Module Load Time

Most flags are read at module load time (static exports). These CANNOT use `Env.get()` directly because:

1. `Env` namespace may not be imported yet
2. Values are cached as module constants

**Options:**

1. Keep `process.env` for static flags (they're read once at startup)
2. Make all flags dynamic getters (like OPENCODE_CONFIG_DIR)
3. Import Env and use it (circular dependency risk)

**Recommendation**: Keep static flags as `process.env` reads - they're intentionally cached at startup. Only dynamic getters (lines 67, 78, 89) should use `Env.get()`.

### global/index.ts - Bootstrap Path

`Global.Path.home` uses `process.env.OPENCODE_TEST_HOME` - this is a getter that's accessed very early. Should migrate to `Env.get()` for consistency.

### Circular Dependencies

`Env` namespace is defined in `env/index.ts`. Files that import Env must not be imported by `env/index.ts`.

- Current `env/index.ts` imports: `Instance` from `project/instance.ts`
- Safe to import Env from most files

## PR Requirements (from CONTRIBUTING.md)

- **Issue First**: Already have #12698
- **PR Title**: `fix(opencode): migrate process.env to Env namespace (#12698)`
- **Size**: This is large but cohesive (single concern)
- **Verification**: `bun test` + `bun typecheck`
- **Link issue**: `Fixes #12698`
