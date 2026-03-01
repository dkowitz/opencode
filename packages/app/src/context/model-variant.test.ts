import { describe, expect, test } from "bun:test"
import { cycleModelVariant, getConfiguredAgentVariant, resolveModelVariant } from "./model-variant"

describe("model variant", () => {
  test("resolves configured agent variant when model supports variant", () => {
    const value = getConfiguredAgentVariant({
      agent: {
        model: { providerID: "openai", modelID: "gpt-5.2" },
        variant: "xhigh",
      },
      model: {
        providerID: "anthropic",
        modelID: "claude-sonnet-4",
        variants: { low: {}, high: {}, xhigh: {} },
      },
    })

    expect(value).toBe("xhigh")
  })

  test("ignores configured variant when model does not support it", () => {
    const value = getConfiguredAgentVariant({
      agent: {
        model: { providerID: "openai", modelID: "gpt-5.2" },
        variant: "xhigh",
      },
      model: {
        providerID: "anthropic",
        modelID: "claude-sonnet-4",
        variants: { low: {}, high: {} },
      },
    })

    expect(value).toBeUndefined()
  })

  test("prefers selected variant over configured variant", () => {
    const value = resolveModelVariant({
      variants: ["low", "high", "xhigh"],
      selected: "high",
      configured: "xhigh",
    })

    expect(value).toBe("high")
  })

  test("starts cycling from first variant when no explicit selection", () => {
    const value = cycleModelVariant({
      variants: ["low", "high", "xhigh"],
      selected: undefined,
      configured: "high",
    })

    expect(value).toBe("low")
  })

  test("starts from first even when configured is last", () => {
    const value = cycleModelVariant({
      variants: ["low", "high", "xhigh"],
      selected: undefined,
      configured: "xhigh",
    })

    expect(value).toBe("low")
  })

  test("cycles through all variants from explicit selection", () => {
    const variants = ["low", "high", "xhigh"]
    const first = cycleModelVariant({ variants, selected: undefined, configured: "high" })
    const second = cycleModelVariant({ variants, selected: first, configured: "high" })
    const third = cycleModelVariant({ variants, selected: second, configured: "high" })
    const fourth = cycleModelVariant({ variants, selected: third, configured: "high" })

    expect(first).toBe("low")
    expect(second).toBe("high")
    expect(third).toBe("xhigh")
    expect(fourth).toBeUndefined()
  })
})
