# calculate-reading

Private HTTP adapter for the shared Training engine.

## Local development

Build the engine before serving the function:

```sh
pnpm build
supabase start
supabase functions serve calculate-reading --no-verify-jwt
```

Set `TRAINING_AGENT_KEYS_JSON` in the local Supabase function environment. It maps agent IDs to SHA-256 hashes of their bearer secrets:

```json
{ "agent-dev": "<64-character-lowercase-sha256-hex>" }
```

Generate a hash locally with:

```sh
printf '%s' "$TRAINING_AGENT_SECRET" | sha256sum
```

Use the raw secret only in the agent's secret store. The request header is
`Authorization: Bearer agent-dev.<raw-secret>`.

## Deploy

Configure `TRAINING_AGENT_KEYS_JSON` with the Supabase CLI or Dashboard secret
manager, then run:

```sh
pnpm build
supabase functions deploy calculate-reading
```

Do not put agent secrets, project service-role keys, or other privileged
Supabase credentials in browser code, skills, repository files, or logs.

The function accepts `POST` JSON with `apiVersion: 1` and an `input` matching
the TrainingInput contract. It returns `apiVersion`, `engineVersion`, and the
engine result. It does not persist data or fetch provider data.
