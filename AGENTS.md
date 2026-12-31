# AGENTS.md

Operating manifest for AI agents (and humans) working on **training**.
Read natively by Codex, Gemini CLI, Copilot, Cursor, etc.; Claude Code loads it via the
`@AGENTS.md` import in `CLAUDE.md` (Claude Code reads CLAUDE.md, not AGENTS.md).

Training is a **competence only**, on the external-memory model: the user declares
their sources to their LLM, the host LLM connects, reads the external memory,
translates it into a normalized JSON and presents it; the domain returns a dated
read, proposed to the external memory and written by the host on approval. The
domain connects to nothing, holds no token, hosts no personal state.

**Reference files — read the source, never restate it here (DRY):**
- Data contract (consumed/produced, markers, neutral score, licences) → [`contrat.md`](contrat.md)
- Input schema + example → [`schemas/training-input.schema.json`](schemas/training-input.schema.json), [`schemas/training-input.example.json`](schemas/training-input.example.json)
- The single skill → [`skills/daily-read/SKILL.md`](skills/daily-read/SKILL.md)
- Online surface → [`llms.txt`](llms.txt), single source, served at https://training.nicolasjouanno.com/llms.txt

This manifest states *rules*; the files above hold *procedures and formats*. When a rule
needs a procedure, link to its file — don't copy it.

---

## Layout

| Path | Role | Rule |
|------|------|------|
| `skills/daily-read/` | The single skill | Distribution is the skill alone |
| `schemas/` | Input JSON Schema + example | Versioned with the contract |

There is no adapter layer: a new provider is a translation the host performs
before presenting the JSON, not code added to the domain.

### Calibration constants are founder-owned

The calculations and the crossing rule live in the skill, `contrat.md` and `llms.txt` — changing them is a deliberate, gated act requiring explicit founder authorization. The score thresholds (45 / 60 / 80), the TSB bands, the per-athlete threshold and FTP, the
`faimNormal`/`soifNormal` baselines — these are **calibrated by the founder against real
data**, not invented by an agent. The current values are the **official v1 defaults**
(founder decision 2026-07-03), to be refined against real data during the beta.

---

## Invariants (never break — they're also public-facing)

- **L212-1 (French sport law):** output is an **educational read**, never a prescription
  (no target watts/paces/HR/durations/TSS). Naming is **copilot / assistant — never "coach"
  / "trainer" / "entraîneur"** in any public text. The athlete decides.
- **YMYL:** weight is a **trend, never a diagnosis** (no BMI/body-fat verdicts). No
  prescriptive nutrition.
- **Privacy:** **no PII** in the repo (no real addresses, no ID numbers, no personal
  emails; no precise GPS spots in fixtures).
- **Provenance first-class:** every metric carries its provenance and incompatibility flag.
  Prefer recomputing load from raw; if you take an incompatible provider value, flag it.
  A neutral-default score is never presented as measured (see `contrat.md`).
- **Consent:** access consent to the user's sources belongs to the external memory and
  the host LLM. The domain keeps no consent registry; it only knows action approval in
  conversation (write the proposed read, or not).
- **Zero infra:** no server, no telemetry, no network calls, no token, no stored state.
- **License:** code and schema MIT (`LICENSE`), content CC BY 4.0 (`LICENSE-DATA`). The moat is the method and the voice — not the code.
- **Data contract:** external-memory model — see `contrat.md` (normalized JSON presented by the host LLM, skill-only distribution, `llms.txt` surface).

---

## Package manager & versioning

- **Package manager: pnpm** (pinned via `packageManager` in `package.json`; use `corepack`).
  Don't introduce `npm install` / `package-lock.json` / `yarn.lock` — the lockfile is
  `pnpm-lock.yaml`.
- **Versioning: Changesets + semver.** Every **user-facing** change ships with a changeset:
  ```bash
  pnpm changeset            # add a changeset (pick bump level + summary)
  pnpm version-packages     # consume changesets → bump version + write CHANGELOG.md
  ```
  Config in `.changeset/config.json` (`baseBranch: master`, `access: public`). Don't
  hand-edit `version` in `package.json` — let Changesets do it. Tooling/internal-only
  changes don't need a changeset.

---

## Git

- Commit at any time: `.husky/pre-commit` only scans for secrets.
- `.husky/pre-push` runs the privacy scan of nicolasjouanno.com, then
  `$HOME/alfred/hooks/scheduled-push.sh`: during the window a push is queued and leaves at the
  next slot, with its commits redated. Founder bypass (with risk mention): `git push --no-verify`.

Privacy audit before committing — generic patterns (no PII inlined here on purpose):
```bash
grep -rinE "[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}" . \
  --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=dist
```
Expected: no matches.

---

## Conventions

- Branch: feature work off `master`.
- Commits: conventional (`feat(domain): …`, `docs: …`, `chore: …`).
- Dates: absolute `YYYY-MM-DD`.
- Keep files focused: one responsibility each; split when a file grows unwieldy.
- Present state only in files: describe what is, not the path taken to get there.

## Studio governance

This repo belongs to Nicolas Jouanno's studio. Cross-cutting governance — voice, conventions,
activity window — lives in an external knowledge space, **outside this repo**. If you don't
have access to it, flag it to the founder rather than improvising local doctrine.
