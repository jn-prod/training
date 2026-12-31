# Training

**An open training-reading competence for AI.** It crosses your objective form
(training load: TSS → CTL/ATL/TSB) with how you actually feel (a 7-marker
journal) and reads your day — **green, amber, or red**, and *why*. Educational,
never a prescription. You decide; it helps you read yourself more clearly.

## How it works

Training is a competence only, on the external-memory model:

- You declare your sources (activity history, journal, objectives, profile) to
  **your LLM** — local files, GitHub, an API, an MCP server, wherever they live.
- The **host LLM** connects, reads your external memory, translates it into one
  normalized JSON and presents it to the domain.
- The domain returns a dated read, **proposed** to your external memory and
  written by the host on your approval. It stores nothing, holds no token,
  connects to nothing.

The numbers and the light are deterministic: TSS by fallback (provided
compatible > power > hrTSS > session-RPE, incompatible provider values flagged),
CTL/ATL as exponential averages (42/7 days), TSB read on the previous day, a
readiness score from the 7 markers (`faim`/`soif` read as deviation from your
personal normal), and the crossing rule — injury/illness always red, low
readiness never green, fresh legs never override a body saying no. A missing
journal day triggers the declared neutral score, never presented as measured.

## Surfaces

- **Skill** (the distribution): [`skills/daily-read/SKILL.md`](skills/daily-read/SKILL.md)
- **Online procedure** for a client that reads one URL: [`docs/llms.txt`](docs/llms.txt) — canonique sur https://training.nicolasjouanno.com/llms.txt
- **Data contract**: [`contrat.md`](contrat.md) — consumed, produced, markers,
  neutral score, connection, consent, licences
- **Input schema**: [`schemas/training-input.schema.json`](schemas/training-input.schema.json)
  (+ [example](schemas/training-input.example.json))
- **Code**: pure domain in [`src/domain/`](src/domain/), entry
  `lectureDuJour(input)` in [`src/app/lecture-du-jour.ts`](src/app/lecture-du-jour.ts),
  host-side translation help in [`src/host/`](src/host/)


## License

Code and schema: [MIT](LICENSE). Content (skill, method, `llms.txt`,
contract, docs): [CC BY 4.0](LICENSE-DATA), attribution « Training — Nicolas
Jouanno ». The moat is the method and the voice — not the code.
