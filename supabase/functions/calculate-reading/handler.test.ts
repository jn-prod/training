import { describe, expect, it } from "vitest"
import { calculateReading, assertTrainingInput } from "../../../src/index.js"
import type { TrainingInput } from "../../../src/ports/use-cases.js"
import { createHandler } from "./handler.ts"

const secret = "local-test-agent-secret-with-more-than-32-bytes"
const hash = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

const input: TrainingInput = {
  format: "1.0",
  date: "2026-12-31",
  profile: { maxHr: 190, faimNormal: 3, soifNormal: 3 },
  activities: [],
  journal: [],
  objectives: [],
}

const makeRequest = (body: unknown, authorization = `Bearer agent-test.${secret}`) =>
  new Request("https://training.test/functions/v1/calculate-reading", {
    method: "POST",
    headers: { authorization, "content-type": "application/json" },
    body: JSON.stringify(body),
  })

describe("calculate-reading handler", () => {
  it("rejects missing and invalid credentials", async () => {
    const handler = createHandler({
      calculateReading: () => ({}),
      assertTrainingInput: () => {},
      agentKeys: { "agent-test": await hash(secret) },
    })

    expect((await handler(makeRequest({ apiVersion: 1, input }, ""))).status).toBe(401)
    expect((await handler(makeRequest({ apiVersion: 1, input }, "Bearer agent-test.wrong"))).status).toBe(401)
  })

  it("rejects methods other than POST", async () => {
    const handler = createHandler({
      calculateReading: () => ({}),
      assertTrainingInput: () => {},
      agentKeys: {},
    })
    expect((await handler(new Request("https://training.test", { method: "GET" }))).status).toBe(405)
  })

  it("rejects unsupported API versions and invalid engine input", async () => {
    const handler = createHandler({
      calculateReading: () => ({}),
      assertTrainingInput,
      agentKeys: { "agent-test": await hash(secret) },
    })

    expect((await handler(makeRequest({ apiVersion: 2, input }))).status).toBe(400)
    expect((await handler(makeRequest({ apiVersion: 1, input: { format: "invalid" } }))).status).toBe(400)
  })

  it("returns the exact shared engine result", async () => {
    const handler = createHandler({
      calculateReading: (value) => calculateReading(value as TrainingInput),
      assertTrainingInput: (value) => assertTrainingInput(value as TrainingInput),
      agentKeys: { "agent-test": await hash(secret) },
    })

    const response = await handler(makeRequest({ apiVersion: 1, input }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      apiVersion: 1,
      result: calculateReading(input),
    })
  })

  it("rejects malformed JSON", async () => {
    const handler = createHandler({
      calculateReading: () => ({}),
      assertTrainingInput: () => {},
      agentKeys: { "agent-test": await hash(secret) },
    })
    const request = new Request("https://training.test", {
      method: "POST",
      headers: { authorization: `Bearer agent-test.${secret}` },
      body: "{",
    })
    expect((await handler(request)).status).toBe(400)
  })
})
