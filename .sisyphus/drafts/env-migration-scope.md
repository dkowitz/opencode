# Draft: Expanded Env Fix Scope

## Requirements (confirmed)

- **Original issue #12698**: Fix Env.all() caching preventing late-set env var detection
- **Expanded scope**: Migrate explicit process.env TODOs in provider.ts to use Env namespace

## TODOs Found in Codebase

### provider.ts:200-201 (Amazon Bedrock)

```typescript
// TODO: Using process.env directly because Env.set only updates a process.env shallow copy,
// until the scope of the Env API is clarified (test only or runtime?)
const awsBearerToken = iife(() => {
  const envToken = process.env.AWS_BEARER_TOKEN_BEDROCK
  if (envToken) return envToken
  if (auth?.type === "api") {
    process.env.AWS_BEARER_TOKEN_BEDROCK = auth.key // <-- Should use Env.set()
    return auth.key
  }
  return undefined
})
```

### provider.ts:385-386 (SAP AI Core)

```typescript
// TODO: Using process.env directly because Env.set only updates a shallow copy (not process.env),
// until the scope of the Env API is clarified (test only or runtime?)
const envServiceKey = iife(() => {
  const envAICoreServiceKey = process.env.AICORE_SERVICE_KEY
  if (envAICoreServiceKey) return envAICoreServiceKey
  if (auth?.type === "api") {
    process.env.AICORE_SERVICE_KEY = auth.key // <-- Should use Env.set()
    return auth.key
  }
  return undefined
})
```

## Technical Decisions

- **Fix Env first**: Task 1-3 fix Env.set() to update actual process.env in production
- **Then migrate**: Task 4 replaces direct process.env calls with Env.get()/Env.set()
- **Remove TODOs**: Once migrated, delete the TODO comments (they become obsolete)

## Scope Boundaries

### INCLUDE

- Fix Env caching (original plan)
- Migrate 2 explicit TODO locations in provider.ts
- Remove the TODO comments after migration

### EXCLUDE (separate effort)

- Migration of other 99 process.env usages
- Subprocess environment spreads (...process.env)
- System-level reads (SHELL, EDITOR, proxies)
- Flag reads in flag/flag.ts

## Migration Pattern

**Before:**

```typescript
const envToken = process.env.AWS_BEARER_TOKEN_BEDROCK
if (auth?.type === "api") {
  process.env.AWS_BEARER_TOKEN_BEDROCK = auth.key
  return auth.key
}
```

**After:**

```typescript
const envToken = Env.get("AWS_BEARER_TOKEN_BEDROCK")
if (auth?.type === "api") {
  Env.set("AWS_BEARER_TOKEN_BEDROCK", auth.key)
  return auth.key
}
```
