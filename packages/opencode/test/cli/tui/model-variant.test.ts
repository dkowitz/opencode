import { describe, expect, test } from "bun:test"
import {
  cycleModelVariant,
  getConfiguredAgentVariant,
  resolveModelVariant,
} from "../../../src/cli/cmd/tui/context/model-variant"

describe("tui model variant", () => {
  test("resolves configured variant when active model supports it", () => {
    const value = getConfiguredAgentVariant({
      agent: { variant: "high" },
      model: { variants: { low: {}, high: {} } },
    })

    expect(value).toBe("high")
  })

  test("prefers selected variant over configured variant", () => {
    const value = resolveModelVariant({
      variants: ["low", "high", "xhigh"],
      selected: "xhigh",
      configured: "high",
    })

    expect(value).toBe("xhigh")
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
