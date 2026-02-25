import { createMemo, createResource, onCleanup, type Accessor } from "solid-js"
import { useLocal } from "@tui/context/local"
import { useSDK } from "@tui/context/sdk"
import { useSync } from "@tui/context/sync"
import type { UsageResult } from "./usage-data"
import { resolveUsageProvider, type UsageDisplayMode, type UsageScope } from "@/usage/command"

type UsageResource = {
  data: Accessor<UsageResult | undefined>
  refetch: () => void
  scope: () => UsageScope
  provider: () => string | null
}

export async function fetchUsage(
  sdk: ReturnType<typeof useSDK>,
  params: {
    provider?: string
    refresh?: boolean
    command?: string
    modelProviderID?: string
    showUsageProviderScope?: UsageScope
    showUsageValueMode?: UsageDisplayMode
  },
): Promise<UsageResult> {
  const response = await sdk.client.usage.get(params)
  const data = response.data as UsageResult | undefined
  return {
    entries: data?.entries ?? [],
    errors: data?.errors ?? [],
    error: data?.error,
    mode: data?.mode,
  }
}

export function useUsageResource(): UsageResource {
  const sync = useSync()
  const local = useLocal()
  const sdk = useSDK()

  const scope = createMemo<UsageScope>(() => sync.data.config.tui?.show_usage_provider_scope ?? "current")
  const provider = createMemo(() =>
    resolveUsageProvider({
      scope: scope(),
      modelProviderID: local.model.current()?.providerID ?? null,
    }),
  )

  const [data, { refetch }] = createResource(
    () => ({ scope: scope(), provider: provider() }),
    async ({ scope, provider }) => {
      if (scope === "current" && !provider) {
        return { entries: [], errors: [] }
      }
      return fetchUsage(sdk, { provider: provider ?? undefined, refresh: false })
    },
    { initialValue: { entries: [], errors: [] } },
  )

  const unsubscribe = sdk.event.on("usage.updated", (evt) => {
    const currentScope = scope()
    const currentProvider = provider()
    if (currentScope === "current" && currentProvider && evt.properties.provider !== currentProvider) return
    refetch()
  })
  onCleanup(() => unsubscribe())

  return {
    data,
    refetch,
    scope,
    provider,
  }
}
