# Tests

## `regression/run.py` (v2.36.1) : à lancer avant chaque livraison
`npm test`, ou `npx vite build && python3 tests/regression/run.py [nom…]`. Fonctionne depuis le dépôt, sans chemin fixe ni Internet, avec de vraies assertions : code retour 1 si un défaut revient. `DIST=dossier` teste une autre version ; `CHROME=chemin` choisit le navigateur.

---

# Tests de non-régression (Playwright, Python)

Prérequis : Google Chrome (`/usr/bin/google-chrome`), `pip install playwright pillow`, puis `npx vite build`.

- `serve.sh` sert `dist/` sur le port 8766 ; les chemins `/home/claude/...` sont à adapter.
- `all.sh` lance la suite. Un test est bon si `errors []` s'affiche et si le code retour est 0. `t62`, `t64` et `t70` n'affichent pas de ligne `errors`.
- `t83`, `t85` à `t91` : mode prière (reconnaissance vocale simulée). `t88` : 2 400 mots lus avec erreurs d'écoute.
- `t92` : carte du dhikr (appui long). `t93` : mise à jour depuis la version publiée (attend l'ancien build dans `/tmp/old/dist`).
- `aud1` données corrompues et tailles d'écran · `aud2` réseau et hors connexion · `aud3` contraste (axe-core dans `/tmp/esl`) et vitesse.
