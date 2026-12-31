type Dependencies = {
  calculateReading: (input: unknown) => unknown
  assertTrainingInput: (input: unknown) => void
  agentKeys: Record<string, string>
}

const MAX_BODY_BYTES = 64 * 1024
const MIN_SECRET_BYTES = 32

const response = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  })

const digest = async (value: string) => {
  const bytes = new TextEncoder().encode(value)
  const hash = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

const equal = (left: string, right: string) => {
  if (left.length !== right.length) return false
  let difference = 0
  for (let i = 0; i < left.length; i++) difference |= left.charCodeAt(i) ^ right.charCodeAt(i)
  return difference === 0
}

const authenticate = async (request: Request, agentKeys: Record<string, string>) => {
  const header = request.headers.get("authorization")
  const match = header?.match(/^Bearer ([^.]+)\.(.+)$/)
  if (!match) return false

  const [, agentId, secret] = match
  if (new TextEncoder().encode(secret).byteLength < MIN_SECRET_BYTES) return false
  if (!Object.hasOwn(agentKeys, agentId)) return false
  const expected = agentKeys[agentId]
  if (typeof expected !== "string" || !/^[a-f0-9]{64}$/i.test(expected)) return false
  return equal(await digest(secret), expected.toLowerCase())
}

export const createHandler = (dependencies: Dependencies) => async (request: Request): Promise<Response> => {
  if (request.method !== "POST") return response({ error: "method_not_allowed" }, 405)

  if (!await authenticate(request, dependencies.agentKeys)) {
    return response({ error: "unauthorized" }, 401)
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0)
  if (declaredLength > MAX_BODY_BYTES) return response({ error: "payload_too_large" }, 413)

  let body: unknown
  try {
    const raw = await request.text()
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
      return response({ error: "payload_too_large" }, 413)
    }
    body = JSON.parse(raw)
  } catch {
    return response({ error: "invalid_json" }, 400)
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return response({ error: "invalid_request" }, 400)
  }

  const payload = body as Record<string, unknown>
  if (payload.apiVersion !== 1) return response({ error: "unsupported_api_version" }, 400)
  if (!payload.input || typeof payload.input !== "object" || Array.isArray(payload.input)) {
    return response({ error: "invalid_input" }, 400)
  }

  try {
    dependencies.assertTrainingInput(payload.input)
  } catch {
    return response({ error: "invalid_input" }, 400)
  }

  try {
    const result = dependencies.calculateReading(payload.input)
    return response({ apiVersion: 1, result }, 200)
  } catch {
    return response({ error: "calculation_failed" }, 500)
  }
}
