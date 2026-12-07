# 🐻 The Little Trading Post

**A playable, offline-first browser game about a young brown bear cub who owns a woodland trading post.** Other cubs have independent wants, memories, families, possessions, and their own trading lives.

> Project owner: `importedcadaver-dotcom` · Release metadata is in [VERSION](VERSION) · Status: **active private-game development / unfinished systems**
>
> **Content warning:** Fictional underage animal characters, substance use/addiction, contraband, coercion, starvation, injury and death can occur. These are game systems with consequences, not real-world instructions.

## ▶️ Play

1. From this GitHub page select **Code → Download ZIP**, and extract the archive.
2. Open **[`index.html`](index.html)** in Chrome or Edge.
3. Choose **New Game** or **Continue**. No account, install, server, or payment required.

The [deployment workflow](.github/workflows/deploy-pages.yml) publishes the game to GitHub Pages after verification. To play in a browser without downloading, use:
**https://importedcadaver-dotcom.github.io/trading-bear-cubs/** (site updates only after the passing gameplay-test deployment).

## 📁 Project layout

| Location | What it contains |
|---|---|
| [`index.html`](index.html) | Generated offline game for this checkout |
| [`versions/v1/`](versions/v1/) | Original prototype HTML |
| [`versions/v2/`](versions/v2/) | v2 playable HTML |
| [`versions/v3/`](versions/v3/) | v3 playable HTML |
| [`versions/v4/`](versions/v4/) | v4 playable HTML |
| [`versions/v5/`](versions/v5/) | Historical v5 playable HTML, preserved before v5.1 |
| [`docs/v3/`](docs/v3/) | Original catalog, drop weights, rarity, research, dependency & QA reports |
| [`docs/v4/`](docs/v4/) | Item-use audit and v4 research/QA |
| [`docs/v5/`](docs/v5/) | [Audit](docs/v5/AUDIT_V5.md), [requirements](docs/v5/REQUIREMENTS_V5.md), [drug economy](docs/v5/DRUG_ECONOMY_V5.md), [tests](docs/v5/TEST_REPORT_V5.md), [roadmap](docs/v5/ROADMAP_V5.md) |
| [`docs/canon/`](docs/canon/) | Frozen Edition 1.0 bear-substance encyclopedia |
| [`docs/ENGINEERING_V51.md`](docs/ENGINEERING_V51.md) | v5.1 engineering and QA overview |
| [`CHANGELOG.md`](CHANGELOG.md) | Release changes and known limits |
| [`docs/briefs/`](docs/briefs/) | Historical design prompts and development instructions |
| [`docs/PROJECT_HISTORY.md`](docs/PROJECT_HISTORY.md) | Design decisions, deferred requests, provenance |
| [`archives/`](archives/) | Previously committed reconstructed ZIP snapshots; new generated archives and screenshots are provided as downloadable [Actions run artifacts](../../actions/workflows/build-downloads.yml), not pushed into protected `main` |


## Maintained source and offline build

The deployed `index.html` is a **generated standalone HTML build** and still works without installing anything. Its inputs are listed in [`scripts/build_standalone.py`](scripts/build_standalone.py). Edit the template, [runtime layers](src/runtime/layers/), or [shared gameplay and save modules](src/lib/), then run:

```bash
python scripts/build_standalone.py
python scripts/build_standalone.py --check
```

GitHub Actions checks that the generated HTML matches its source. The offline game and Vitest use the same barter, inventory, collision and migration rules. See the [runtime architecture and audit](docs/RUNTIME_RELIABILITY.md) for ownership and remaining compatibility paths.

The [v5.3 connected economy guide](docs/CONNECTED_ECONOMY.md) describes household demand, honey payments, deliberate supply gathering, next-morning projects and the tested seven-day route. Open **Today’s plans** before setting out; ask a nearby cub about their request to hear and confirm an offer. The economy rules live in `src/lib/woodland-economy.mjs`; its UI/simulation adapter is `src/runtime/woodland-economy.js`, explicitly listed by the standalone generator.

## Development and automated QA

The HTML needs no runtime dependencies. Optional development tools:

```bash
npm install
npm run dev       # Vite development server
npm run test      # Vitest pure economy checks
npm run build     # Static output in dist/
python tests/reliability_v51.py  # Requires Playwright Chromium
pytest -q tests/test_state_invariants_v51.py # Requires Hypothesis + Playwright
```

GitHub Pages deploys **only after the browser and economic checks pass**. [Releases](https://github.com/importedcadaver-dotcom/trading-bear-cubs/releases) provide versioned downloads, while [Issues](https://github.com/importedcadaver-dotcom/trading-bear-cubs/issues) track the remaining feature work. The CodeQL, Dependabot and Codespaces configurations are in `.github/` and `.devcontainer/`.

## Core premise

You start with **three berries and a very nice stick**. Cub-owned objects have **personal value**, not only a universal price. The game combines bartering, friendship, family, rivalry, exploration, crafting, property management, survival, rarity, fictional contraband, and emergent NPC behavior.

V5.1 repairs mouse click alignment and obstacle-aware Mama navigation, rejects free-reputation null trades, adds a compact always-visible needs HUD, mobile following camera and animated item exchanges. It also adds Playwright, Hypothesis, Vitest, Vite, CodeQL, Dependabot, and versioned release tooling.

## Important remaining work

V5.1 is playable but **not a finished, fully polished indie game**. See [ROADMAP_V5](docs/v5/ROADMAP_V5.md) and [AUDIT_V5](docs/v5/AUDIT_V5.md). Particularly incomplete: full NPC pathfinding, deep event histories, unique world animations for all actions, extensive newborn care, physically modeled honey containers, complete accessibility/migration testing, and long-form balance.

Tutorial duration and extreme rival-crime branches are **not automatically approved**. Do not silently replace player decisions or label untested features as complete.

## Source preservation

Older builds are in `versions/`. The historical ZIPs included large amounts of repeated data; the readable playable HTML and reports are stored separately to avoid making the current game harder to find. GitHub can create a ZIP of any snapshot via **Code → Download ZIP**. If `archives/` exists, it contains generated version-specific download bundles rather than byte-for-byte originals.

Files and facts are based on the actual project artifacts available from the ChatGPT development conversation. A full private chat transcript, inaccessible binary attachments, or unstored prior tool state should not be represented as recovered.

## Contributing / project rules

- Preserve the existing game and saved state when feasible.
- Prefer visible world actions to text-only state changes.
- Require physical location and inventory ownership for trade/interactions.
- Maintain rarity probabilities independently of sentimental value.
- Preserve the frozen substance-lore canon; any new local item is not automatically approved global canon.
- Record each feature as **implemented / partial / missing / untested**, with reproducible evidence.
- The user's supplied design prompts and specific corrections outrank unapproved proposals.

**No license has been added**; public repository visibility alone does not grant third-party reuse rights.
