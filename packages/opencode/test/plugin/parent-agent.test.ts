import { describe, expect, test } from "bun:test"
import { SessionPrompt } from "../../src/session/prompt"
import { MessageV2 } from "../../src/session/message-v2"

describe("parentAgent hook input", () => {
  test("PromptInput accepts parentAgent", () => {
    const input = SessionPrompt.PromptInput.parse({
      sessionID: "ses_test",
      agent: "scout",
      parentAgent: "coder",
      parts: [{ type: "text", text: "test" }],
    })
    expect(input.parentAgent).toBe("coder")
  })

  test("PromptInput parentAgent is optional", () => {
    const input = SessionPrompt.PromptInput.parse({
      sessionID: "ses_test",
      agent: "scout",
      parts: [{ type: "text", text: "test" }],
    })
    expect(input.parentAgent).toBeUndefined()
  })

  test("ShellInput accepts parentAgent", () => {
    const input = SessionPrompt.ShellInput.parse({
      sessionID: "ses_test",
      agent: "coder",
      parentAgent: "orchestrator",
      command: "ls",
    })
    expect(input.parentAgent).toBe("orchestrator")
  })

  test("UserMessage stores parentAgent", () => {
    const msg = MessageV2.User.parse({
      id: "msg_test",
      sessionID: "ses_test",
      role: "user",
      time: { created: Date.now() },
      agent: "scout",
      parentAgent: "coder",
      model: { providerID: "test", modelID: "test" },
    })
    expect(msg.parentAgent).toBe("coder")
  })

  test("UserMessage parentAgent is optional (top-level agent)", () => {
    const msg = MessageV2.User.parse({
      id: "msg_test",
      sessionID: "ses_test",
      role: "user",
      time: { created: Date.now() },
      agent: "coder",
      model: { providerID: "test", modelID: "test" },
    })
    expect(msg.parentAgent).toBeUndefined()
  })
})
