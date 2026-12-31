# Training

**An open training-reading competence for AI.** It crosses your objective form
(training load: TSS → CTL/ATL/TSB) with how you actually feel (a 7-marker
journal) and reads your day — **green, amber, or red**, and *why*. Educational,
never a prescription. You decide; it helps you read yourself more clearly.

## How it works

Training uses an external-memory model and a **shared deterministic engine**:

- You declare your sources (activity history, journal, objectives, profile) to
  your LLM. The host collects the data and normalizes it to the input contract.
- The host calls the public `calculateReading(input)` entry point from
  `src/index.ts`. It does not recalculate TSS, PMC, readiness or the decision.
- The same compiled ES module is used in the browser and in server/agent
  runtimes. The browser playground in `playground/` is a thin client of that
  module, not a second implementation.
- A private Supabase Edge Function exposes the same engine to remote agents.
  The HTTP adapter authenticates the agent and validates the request; it does
  not implement business calculations or persist user data.
- The host explains the returned reading and proposes it for external-memory
  write. Nothing is stored by the engine; writing requires user approval.

The engine is pure TypeScript: no network, credentials, personal state or
provider-specific dependencies. Its results are reproducible for identical
inputs and engine versions. This is algorithmic reproducibility, not a medical
validation of the indicators.

## Development

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
```

After `pnpm build`, serve the repository root with a static HTTP server and
open `/playground/` to execute the shared engine in a browser.

## Private agent API

The Supabase Edge Function is `POST /functions/v1/calculate-reading`. Its
request body contains `apiVersion: 1` and an `input` matching
`TrainingInput`. It returns `apiVersion`, `engineVersion`, and the engine
result.

Each agent uses a dedicated bearer credential in the form
`agent-id.raw-secret`. Configure `TRAINING_AGENT_KEYS_JSON` as a Supabase
function secret, mapping agent IDs to SHA-256 hashes of their secrets. Keep
the raw secret only in the agent's secret store. Never embed it in browser
code, skills, repository files, or logs. See
[`supabase/functions/calculate-reading/README.md`](supabase/functions/calculate-reading/README.md)
for local setup and deployment.

The function has no database dependency and does not fetch Strava or other
provider data. The agent remains responsible for collecting and normalizing
the input before calling the endpoint.

## Surfaces

- **Skill**: [`skills/daily-read/SKILL.md`](skills/daily-read/SKILL.md)
- **Online procedure**: [`llms.txt`](llms.txt) — canonique sur https://training.nicolasjouanno.com/llms.txt
- **Data contract**: [`contrat.md`](contrat.md)
- **Input schema**: [`schemas/training-input.schema.json`](schemas/training-input.schema.json)

## License

Code and schema: [MIT](LICENSE). Content (skill, method, `llms.txt`,
contract, docs): [CC BY 4.0](LICENSE-DATA), attribution « Training — Nicolas
Jouanno ». The moat is the method and the voice — not the code.
