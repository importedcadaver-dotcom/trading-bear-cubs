# Connected woodland economy — v5.3.0

## Base and scope

Inspected 2026-12-06. `main` was `42a1ca32d8c1db99ac8badd5b05f80c3640bd108`.
PRs #23 (`74eeece`), #26 (`b568200`), #27 (`cdd37bd`), and #28 (`37bbbb2`) were open, unmerged, and had successful gameplay, CodeQL and archive runs. Work starts at #28, which already contains the other three. No PR was merged. Issues #4, #6, #7 and #17 remain outstanding.

Baseline: standalone parity and 13 Vitest tests passed. Existing reliability (17 checks), save security, actual archived v1–v5 migration, physical encounters, ribbon mouse (both tutorial orders and reserved gifts), accessibility and playable-day suites passed before integration. Local browser launch initially stalled inside the execution sandbox; the same suites passed with permitted browser execution. This was an environment restriction, not a game failure.

This is a household economy slice, not a stock exchange or a finished farming/life simulation. Existing characters, artwork, treasure rarity, substance canon and danger stories remain. No historical release was edited.

## Economy rules

- **Sources:** Existing exploration pools recover at dawn. Deliberate supply trips choose a berry/leaf at woodland bushes, a stick/plank/acorn at the fallen log, or fish/clay/water from the safe riverside bank. Each finds one good, spends energy and uses the existing daily exploration allowance and local pool. Random searches remain available through scenery clicks. Existing recipes transform real materials.
- **NPC production:** A free cub physically at the woods or river can gather one supply per day, with a bag ceiling and a per-good stock ceiling. It produces an item handoff when witnessed and records woodland news. Existing discoveries and face-to-face exchanges remain active.
- **Uses:** Each cub has a small sequence of household plans. Delivery reserves the actual materials in their bag. At the following dawn they consume those materials and advance the plan. Fern's pouch appears in the den, with a ribbon when finished. Pebble's fish appears in his hollow. Supper brought home gives the player eight food. If a cub acquired sufficient supplies independently, they can finish the plan without a player delivery.
- **Demand:** The active request increases that cub's barter valuation by four, separately from sentimental preferences. It persists until fulfilled; no timer punishes a missed request. Completed plans reveal the next need rather than paying again for the same conversation.
- **Prices:** Ordinary supply values start at one or two honey portions, increase by one when open demand exceeds carried supply, and decrease by one when supply exceeds demand by more than five. Values stay between one and three. They count player/NPC carried inventory; this is a local approximation, not a model of all woodland resources.
- **Budgets:** A request offers at most the requesting cub's actual honey. With no honey, the cub may offer one owned, unreserved, ordinary supply instead. The exact offer is shown before confirmation. Buying spare supplies costs the local value plus one honey and transfers that money to the cub, funding later requests. Sentimental and reserved items are excluded from this shop.
- **Currency:** No daily honey allowance was added. Existing honeycomb-to-portions conversion remains a source; existing honey consumption remains a sink. Honeycomb is a food item, while portions are the monetary balance. The panda uses the same ordinary supply values with a buying spread; prices of other existing goods retain their previous formula.
- **Limits:** This first economy deliberately has short household sequences and small budgets. Long-term balance and whether the supply-trip limit feels too restrictive need human play. Projects beyond Fern/Pebble mostly have dialogue, inventory and journal consequences rather than unique scenery.

## Implementation and cleanup inventory

| Responsibility | Owner / change |
| --- | --- |
| Household state, valuation, quotes, atomic settlement, use and NPC supply gathering | `src/lib/woodland-economy.mjs`, DOM-free functions shared by production and Vitest |
| Plans, delivery/purchase conversations, deliberate gathering, home reactions and project drawing | `src/runtime/woodland-economy.js`, called explicitly from existing entry points |
| Morning processing | `bedtime()` calls `advanceHouseholds()` once; persisted economy day prevents replayed consumption |
| NPC behavior | Existing physical scheduler and frame call economic valuation / supply gathering; staggered additional post visits preserve tutorial and mouse priority |
| Notice board | Removed the random daily `v5Quests` generator, its reward handler and the later range wrapper; one `v5ShowNotice()` opens current plans |
| Earlier accepted quests | **Retained compatibility:** existing accepted, unfinished `v5Quests` can be delivered through the named cub's conversation once, with the original relationship/reputation effects; no new legacy quests are generated |
| Save compatibility | Existing migration pipeline initializes missing economy state, validates new fields and preserves inventories; import now closes stale modal consent as well as trade panels and walking targets |
| Input/UI fixes | Request interruptions cancel unfinished NPC encounters without transferring their goods. Dialogue chooses the opposite screen side from its speaker. Phone touch controls moved below the world after reproducing an edge cub blocked by the E button. Modal focus no longer scrolls long plans straight to the footer |
| Crowded cub selection | A repeated week exposed Fern and Waffle's arrival targets only one pixel apart. Post arrivals now use distinct slots; idle cubs ease apart with collision checks, excluding active meetings and travel. Talk/Trade choices name the selected cub, and the browser replay checks that acknowledgment before proceeding. An older crowded save has a focused regression |
| Clock correction | Nighttime action overflow no longer silently advances morning during food/water care. Outside the den Mama's existing curfew action brings the cub home; actual sleep at the nest advances the day. Daytime phase costs and the eight tutorial objectives are unchanged |
| Reservation correction | Gate fee selection now excludes reserved possessions, including delivered household supplies |

No new function-override chain was introduced. The generator checks one owner for the new economy UI/advancement entries and notice board. Remaining inherited extensions documented in `RUNTIME_RELIABILITY.md` still exist; this feature does not claim to complete the entire architectural overhaul.

LF-normalized production input size grew from 335,250 bytes at #28 to approximately 355 KB for the new economy. The generated game grew from 335,704 bytes to approximately 356 KB. Function-expression assignments decreased from 52 to 51 by removing the notice wrapper; the same nine inherited repeatedly assigned names remain. These counts describe this feature's actual scope, not a claim that the remaining inherited extensions were removed.

## Replays

**Unseeded Chrome week:** New Game, make Alder, greet Mama, eat, talk to Pebble. Open Today’s plans. Gather leaves deliberately and deliver them to Fern after the existing tutorial's backpack and first barter objectives. Each day, read the actual requests, gather or craft, meet the named customer, inspect their offer and confirm. Return home, discuss the post with Mama, drink water, eat, and sleep. The recorded run reached morning eight with 100 health and seven honey portions.

| Day | Pursuit and decision | Persistent result / change |
| --- | --- | --- |
| 1 | Two leaves for Fern instead of spending the trips on rare searches | Lined pouch next morning; one honey |
| 2 | Two sticks for Pebble | Lucky fish for his hollow; two honey total |
| 3 | One stick for Waffle, who had already found his snacks independently | Pretend fishing pole plan used; three honey total |
| 4 | Gather sticks, craft two planks, sell one to Moss instead of building with it | Table repair; one plank retained; five honey total |
| 5 | Read Juniper's changed request: she already repaired the bridge independently and now wants a plank | Strengthened bridge plan; six honey total |
| 6 | Read Pebble's changed request for leaves; accept owned goods because he has no honey left | Lined his hiding place; honey stays six |
| 7 | Two acorn caps for Sprout | Beetle hats; seven honey; morning eight |

Raw observations, needs, daily plans, home dialogue and next-morning news are in `test-results/v51/economy-week/seven-day-record.json`. The replay reads state for observations/assertions but never imports state, changes browser storage or uses developer grants.

**Unseeded alternative:** Help Fern with leaves, keep the original stick for a negotiated ribbon trade, deliver the ribbon, see the completed pouch next morning, then spend a day searching the Human Trail instead of taking another household order. The tested day-three search found abandoned edibles and a button, not the rare vape. Returned home and reached morning four with ordinary care. The corrected search assertion requires a new find on day three.

**Seeded cases:** Defined inventories/positions test paused offers, cancel/reopen, repeated confirmation, reservation persistence, changed inventory during import, corrupt economy rejection, finite honey purchases, earlier accepted promises, rapid retargeting, keyboard cancellation, an edge cub on a 390px phone, and a physically built cart unlocking the fourth supply trip. Existing separate seeded tests retain rare vape, river, abduction and death coverage. These are not part of the fresh-save week.

**Offline continuation:** Open root `index.html` using `file://` in Chrome. Import the actual week save through Settings, export through its download control, reload and Continue, then play to morning nine. No test-only state injection is used for this continuation.

## Verification and evidence

Run with Python 3 + Playwright; add `--chrome` to the new scripts for installed Chrome. CI defaults to Chromium.

```text
python scripts/build_standalone.py --check
npm test
npm run build
npm audit --audit-level=high
pytest -q tests/test_state_invariants_v51.py
python tests/reliability_v51.py
python tests/security_v512.py
python tests/historical_save_migrations_v512.py
python tests/world_ui_v52.py
python tests/physical_actions_v523.py
python tests/ribbon_mouse.py
python tests/playable_day.py
python tests/accessibility_v522.py
python tests/creator_gallery.py
python tests/economy_week.py --chrome
python tests/economy_branches.py --chrome
python tests/economy_offline.py --chrome
```

24 Vitest tests pass, including eleven direct economy rules tests. A present but corrupt economy is rejected rather than reset; historical saves with no economy field initialize normally. Build parity, Vite build and state property checks pass. Npm audit reports zero vulnerabilities with network access. All listed existing browser suites passed after the economy/bedtime integration. Mobile/accessibility checks were repeated after moving the touch controls. Creator capture exercised 19 visual options with preview/live/portrait images after reload; three inspection sheets were visually reviewed at normal sizes. The existing playable-day suite also exercises every creator control, invalid names, Back and temperament.

Browser evidence is generated under `test-results/v51/economy-week`, `economy-branches`, `economy-offline` and `ribbon-mouse/creator-gallery`. PR gameplay CI uploads these as an artifact. The PR links its current run and reports final checks separately.

## Experience assessment and remaining work

The connected loop now supports reliable supplies, crafting for an actual customer, limited payment, persistent projects and a different family/treasure route. It has more continuity than independent random quests. The seven-day replay is still weighted toward deliveries. It does not establish sustained fun, deep business competition, seasons, long-form relationships or a fully balanced long-term economy. Household plans repeat after their short sequences. The new ordinary-goods shop is intentionally limited; normal personal barter remains the way to negotiate other treasures. Some older dialogue choices still appear together after Continue. Human playtesting should judge repetition, travel friction, price fairness, controls on real phones and whether the post feels alive enough.

Saving/input and the bedtime correction are the principal regression risks. Historical migrations, pending transfers, stock conservation and both mouse/tutorial orders have dedicated coverage. Zombie/graveyard, new extreme events and stock-market systems were not added.
