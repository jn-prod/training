# Contrat de données — training, compétence seule

*Modèle mémoire externe, décisions du 2026-12-30 (issue #156). Ce contrat est
normatif : il déclare ce que le domaine consomme et produit. L'état transitoire
du code est déclaré en fin de document.*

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

Le domaine ne lit aucun fichier à chemin fixe, n'appelle aucune API, ne détient
aucun token, n'héberge aucun état personnel. Le mapping pur d'un provider
(ex. forme Strava → activité normalisée) est une aide de traduction côté hôte,
pas un adaptateur du domaine : il n'y a pas de « new provider = add an adapter »
côté domaine.

### Marqueurs du journal (relevés dans le code, `src/domain/types.ts`)

Tous requis, entiers 1–5 :

- Directs, 5 = meilleur, contribution `m/5` : `sommeil`, `recuperation`,
  `lassitude` (motivation), `humeur`, `stress` (5 = détendu).
- `faim` et `soif` : pas « plus = mieux » — écart à la normale personnelle
  (`faimNormal`/`soifNormal`, 1–5) : contribution `1 − |x − normale| / 4`, dans
  les deux sens.
- Score de disponibilité = moyenne des 7 contributions × 100, arrondi.
  Drivers dominants = contributions ≤ 0,5.
- `blessure` ou `maladie` = veto rouge absolu, quels que soient les chiffres.

### Score neutre (relevé dans `src/app/lecture-du-jour.ts`)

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
  "date": "2026-06-29",
  "light": "green | amber | red",
  "tsb": 0,
  "tsbProvenance": "provenances des TSS utilisés, incompatibles signalées",
  "score": 0,
  "scoreProvenance": "journal | neutral-default (no journal entry)",
  "reason": "driver(s) dominant(s) ou TSB + score",
  "vigilance": "point de vigilance",
  "recentNarrative": ["YYYY-MM-DD: récit des 7 derniers jours"]
}
```

Règles de calcul (code `src/domain/`, constantes d'époque application) :
TSS par repli `providedTss` compatible > puissance > hrTSS > session-RPE, une
valeur provider incompatible n'est prise qu'en dernier recours et reste
signalée ; CTL/ATL en EWMA (constantes 42/7 jours), TSB lu sur la veille ;
règle de croisement — veto blessure/maladie rouge, score < 45 rouge, < 60
jamais vert, ≥ 80 et TSB ≥ 0 vert, ≥ 80 et TSB < −25 ambre sauf bloc de charge
assumé, jour `rest` reframing vert sauf veto.

## Connexion, consentement, état

- **Connexion** : établie par le LLM hôte, jamais par le domaine.
- **Consentement d'accès** aux sources : relève de la mémoire externe / de
  l'hôte. Le domaine ne tient aucun registre de consentement ; il ne connaît que
  l'approbation d'action en conversation (écrire ou non le produit proposé).
- **Sans état** : aucun cache personnel relu entre sessions, aucune écriture
  dans la mémoire personnelle par le domaine.

## Distribution et licences

- **Skill seul** : [`skills/training/SKILL.md`](skills/training/SKILL.md).
  Pas de zip, pas de parcours no-terminal créant un core.
- **Surface** : [`llms.txt`](llms.txt) (copie publiée `docs/llms.txt`), procédure
  en ligne pour un client qui ne lit qu'une URL, comme les autres domaines.
- **Licences** (pattern gluten) : contenu — skill, méthode, `llms.txt`, ce
  contrat, docs — sous **CC BY 4.0** ([`LICENSE-DATA`](LICENSE-DATA)) ; code et
  schéma sous **MIT** ([`LICENSE`](LICENSE)).
- **Version** : semver via changesets, comme d'habitude.

## État transitoire (2026-12-30)

Ce contrat déclare la cible ; la soustraction du mode produit n'est pas encore
mergée. Tant qu'elle ne l'est pas, le code existant hors contrat — adaptateurs
provider avec token, binaires lisant l'environnement, `core-template/`, accès
disque à chemins fixes, cache d'activités, memory-guard, registre de
consentement, packaging zip — est **hors surface du domaine** et ne doit pas
être présenté comme la façon d'utiliser la compétence. La todo de soustraction
fichier par fichier est dans l'issue #156 et la PR qui introduit ce contrat.
