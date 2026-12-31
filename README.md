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
open `/playground/` to execute the shared engine in a browser. The playground
accepts the normalized JSON input and returns the engine's JSON output.

## Surfaces

- **Skill** (the distribution): [`skills/daily-read/SKILL.md`](skills/daily-read/SKILL.md)
- **Online procedure** for a client that reads one URL: [`llms.txt`](llms.txt) — canonique sur https://training.nicolasjouanno.com/llms.txt
- **Data contract**: [`contrat.md`](contrat.md) — consumed, produced, markers,
  neutral score, connection, consent, licences
- **Input schema**: [`schemas/training-input.schema.json`](schemas/training-input.schema.json)
  (+ [example](schemas/training-input.example.json))


## License

Code and schema: [MIT](LICENSE). Content (skill, method, `llms.txt`,
contract, docs): [CC BY 4.0](LICENSE-DATA), attribution « Training — Nicolas
Jouanno ». The moat is the method and the voice — not the code.
