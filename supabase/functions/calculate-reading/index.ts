import { calculateReading, assertTrainingInput, ENGINE_VERSION } from "../../../dist/index.js"
import type { TrainingInput } from "../../../src/ports/use-cases.ts"
import { createHandler } from "./handler.ts"

const rawKeys = Deno.env.get("TRAINING_AGENT_KEYS_JSON")
if (!rawKeys) throw new Error("TRAINING_AGENT_KEYS_JSON is required")

let agentKeys: Record<string, string>
try {
  const parsed: unknown = JSON.parse(rawKeys)
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Expected an object mapping agent IDs to SHA-256 hashes")
  }
  agentKeys = parsed as Record<string, string>
} catch {
  throw new Error("TRAINING_AGENT_KEYS_JSON must be a JSON object")
}

const handler = createHandler({
  calculateReading: (input) => calculateReading(input as TrainingInput),
  assertTrainingInput: (input) => assertTrainingInput(input as TrainingInput),
  agentKeys,
})

Deno.serve(async (request) => {
  const response = await handler(request)
  if (response.status !== 200) return response

  const body = await response.json()
  return new Response(JSON.stringify({
    ...body,
    engineVersion: ENGINE_VERSION,
  }), {
    status: response.status,
    headers: response.headers,
  })
})
