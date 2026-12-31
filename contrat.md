# Contrat de données — training, compétence seule

*Modèle mémoire externe, décisions du 2026-12-30 (issue #156). Ce contrat est
normatif : il déclare ce que le domaine consomme et produit.*

L'utilisateur déclare ses sources à son LLM (local, GitHub, API, MCP, serveur…).
Le **LLM hôte** établit les connexions, lit la mémoire externe, traduit ce qu'il
y trouve dans le JSON normalisé ci-dessous et le présente au domaine. Le domaine
n'est responsable que de la **compétence** : la lecture du jour — charge
objective (TSS → CTL/ATL/TSB) croisée avec la disponibilité subjective du
journal, le subjectif bornant l'objectif. Lecture éducative, jamais une
prescription.

## Consommé

Un seul objet JSON normalisé, présenté par l'hôte, conforme à
[`schemas/training-input.schema.json`](schemas/training-input.schema.json)
(exemple : [`schemas/training-input.example.json`](schemas/training-input.example.json)) :

- `format` : `"1.0"`.
- `date` : jour lu, `YYYY-MM-DD`.
- `profile` : `maxHr`, `faimNormal`, `soifNormal` requis ; `thresholdHr`, `ftp`
  optionnels.
- `activities` : activités normalisées par l'hôte (pas la forme d'un provider),
  idéalement ~200 jours avant `date` jusqu'à `date` (échauffement EWMA du CTL).
  Chaque activité : `date`, `sport` (énumération fermée du domaine),
  `movingTimeSec` ; optionnels `avgHr`, `power`, `np`, `rpe` (1–10),
  `providedTss {value, provenance, incompatible}`.
- `journal` : jours de journal normalisés, au minimum les 7 jours avant `date`
  et `date` lui-même. Chaque jour : `date`, `intent`
  (`training|competition|rest`), les 7 marqueurs, `blessure`, `maladie`,
  `narrative` (peut être vide) ; optionnels `hrv`, `poulsRepos`, `poids`.
- `objectives` : `name`, `sport`, `startDate`, `endDate`, `kind` (`race|camp`) ;
  peut être vide. Un objectif `camp` couvrant `date` = bloc de charge assumé.

Le moteur métier est le module TypeScript pur de `src/domain/`, orchestré par
`src/app/lecture-du-jour.ts` et exposé via `src/index.ts`. Il ne lit aucun
fichier, n'appelle aucune API, ne détient aucun token et ne stocke aucun état
personnel. Le même module compilé est consommé par le navigateur et par les
runtimes serveur/agent : il n'existe pas de seconde implémentation.

La traduction d'un provider (ex. forme Strava → activité normalisée) est un
adaptateur en amont du contrat. Le mapping Strava fourni dans `src/host/` est
une aide pure, sans connexion ni token. Le LLM hôte collecte les données et
appelle le moteur ; il ne recalcule jamais les métriques ni la décision.

### Marqueurs du journal

Tous requis, entiers 1–5 :

- Directs, 5 = meilleur, contribution `m/5` : `sommeil`, `recuperation`,
  `lassitude` (motivation), `humeur`, `stress` (5 = détendu).
- `faim` et `soif` : pas « plus = mieux » — écart à la normale personnelle
  (`faimNormal`/`soifNormal`, 1–5) : contribution `1 − |x − normale| / 4`, dans
  les deux sens.
- Score de disponibilité = moyenne des 7 contributions × 100, arrondi.
  Drivers dominants = contributions ≤ 0,5.
- `blessure` ou `maladie` = veto rouge absolu, quels que soient les chiffres.

### Score neutre

Aucun jour de journal à `date` ⇒ marqueurs neutres **tous à 3**,
`intent: training`, `blessure/maladie: false`, narrative vide, et
`scoreProvenance: "neutral-default (no journal entry)"`. Le score neutre n'est
pas un nombre fixe : il suit la formule ci-dessus (avec
`faimNormal = soifNormal = 3`, il vaut 71). Il n'est **jamais** présenté comme
mesuré ; l'hôte le dit plainement et invite à remplir le jour. Un jour de
journal incomplet (marqueur manquant) n'est pas une entrée mesurée : l'hôte
complète avec l'utilisateur ou omet le jour, ce qui déclenche le neutre déclaré.

## Produit

Une lecture datée, **proposée** à la mémoire externe et écrite par l'hôte sur
approbation de l'utilisateur. Le domaine ne stocke rien :

```json
{
  "engineVersion": "2.0.0-beta.2",
  "date": "2026-06-29",
  "dailyTss": { "2026-06-29": 42 },
  "ctl": 0,
  "atl": 0,
  "light": "green | amber | red",
  "tsb": 0,
  "tsbProvenance": "provenances des TSS utilisés, incompatibles signalées",
  "score": 0,
  "scoreContributions": { "sommeil": 0.8, "faim": 1 },
  "scoreProvenance": "journal | neutral-default (no journal entry)",
  "reason": "driver(s) dominant(s) ou TSB + score",
  "vigilance": "point de vigilance",
  "recentNarrative": ["YYYY-MM-DD: récit des 7 derniers jours"]
}
```

Les règles exécutables et leurs constantes sont définies une seule fois dans
`src/domain/` et couvertes par les tests Vitest. Le skill et les clients doivent
appeler le moteur partagé ; ils ne doivent pas réimplémenter ces règles.

Priorité de décision v1 : veto blessure/maladie rouge ; score < 45 rouge ;
puis intention `rest` verte ; sinon score < 60 ambre, score ≥ 80 et TSB ≥ 0
vert, score ≥ 80 et TSB < −25 ambre sauf bloc de charge assumé, sinon ambre.
Cette priorité explicite que le repos peut rendre vert un score entre 45 et 59,
mais jamais neutraliser un veto ou un score inférieur à 45.

## Connexion, consentement, état

- **Connexion** : établie par le LLM hôte, jamais par le domaine.
- **Consentement d'accès** aux sources : relève de la mémoire externe / de
  l'hôte. Le domaine ne tient aucun registre de consentement ; il ne connaît que
  l'approbation d'action en conversation (écrire ou non le produit proposé).
- **Sans état** : aucun cache personnel relu entre sessions, aucune écriture
  dans la mémoire personnelle par le domaine.

## Distribution et licences

- **Skill** : [`skills/daily-read/SKILL.md`](skills/daily-read/SKILL.md), qui orchestre
  l'appel au moteur partagé et interprète son résultat.
- **Moteur** : code TypeScript pur dans `src/domain/`, exposé par `src/index.ts`.
  `pnpm build` produit le module ES consommable dans le navigateur ou côté serveur.
  Le playground statique dans `playground/` appelle ce même module après build.
- **Surface** : [`llms.txt`](llms.txt), source unique servie sur https://training.nicolasjouanno.com/llms.txt, procédure
  en ligne pour un client qui ne lit qu'une URL, comme les autres domaines.
- **Licences** (pattern gluten) : contenu — skill, méthode, `llms.txt`, ce
  contrat, docs — sous **CC BY 4.0** ([`LICENSE-DATA`](LICENSE-DATA)) ; code et
  schéma sous **MIT** ([`LICENSE`](LICENSE)).
- **Version** : semver via changesets, comme d'habitude.

