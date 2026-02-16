# Issues: fix-env-caching-12698

## Known Gotchas

### Test Mode Detection

- Use `process.env.OPENCODE_TEST_HOME` - check at call time, NOT module load
- Pattern from `global/index.ts:17`

### Import Path Complexity

- CLI files: `import { Env } from "../../env"` (adjust based on depth)
- Core files: `import { Env } from "./env"` or `"../env"`
- Always verify relative path correctness

### provider.ts TODO Removal

- Lines ~200-201 and ~385-386 have TODO comments about Env.set() shallow copy
- MUST remove these after migration (no longer applies)

### lsp/server.ts Spreads

- 22 `...process.env` spreads - KEEP THESE
- Only migrate direct reads at lines 368,406,462,531,627,739,779,1384,1652,1742,1941
