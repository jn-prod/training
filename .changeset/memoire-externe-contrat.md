---
"feezify": major
---

Modèle mémoire externe : training devient une compétence seule. Contrat
d'entrée déclaré (`contrat.md`) — JSON normalisé présenté par le LLM hôte,
conforme à `schemas/training-input.schema.json` (marqueurs du journal et score
neutre relevés du code d'époque application et déclarés tels quels) ; lecture
datée proposée à la mémoire externe, écrite par l'hôte sur approbation.
Distribution : skill seul (`skills/training/SKILL.md`), plus de zip.
Surface : `llms.txt` en ligne (racine + `docs/llms.txt`), pattern des autres
domaines. Licences alignées sur le pattern gluten, plus libres : contenu
CC BY 4.0, code et schéma MIT (remplace Apache-2.0). Soustraction du mode
produit (adaptateurs, tokens, core-template, cache, consentement recueilli,
packaging) : todo fichier par fichier dans l'issue #156, PR à suivre.
