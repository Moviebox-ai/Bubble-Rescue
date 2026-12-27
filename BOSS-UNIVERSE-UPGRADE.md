# Bubble Rescue – Original Boss Universe Upgrade

This update makes the procedural canvas boss silhouettes visibly different and adds per-boss ability profiles to the existing boss counterattack flow.

## Boss schedule

| Boss | Battle level | Zone | Distinct anatomy | Ability |
|---|---:|---|---|---|
| Bubble King | 10 | 1–10 | Royal jelly mantle and crystal crown | Rainbow Bubble Burst |
| Emberjaw | 20 | 11–20 | Angular obsidian plates and furnace jaw | Molten Fan |
| Voltix | 30 | 21–30 | Reactor chassis and magnetic shoulder coils | Electric Chain |
| Glopzilla | 40 | 31–40 | Asymmetric multi-lobed dripping slime | Toxic Cluster |
| Cryonix | 50 | 41–50 | Faceted ice prism and crystal shoulders | Frost Line |
| Voidmancer | 60 | 51–60 | Tapered shadow cloak and orbiting rune ring | Void Rift |
| Tentaclaw | 70 | 61–70 | Central aquatic mantle and six tentacles | Tentacle Sweep |
| Gravok | 80 | 71–80 | Segmented floating stone plates | Gravity Slam |
| Pyrocore | 90 | 81–90 | Obsidian shell and exposed reactor core | Reactor Pulse |
| Nebulord | 100 | 91–100 | Galaxy orb and three orbital rings | Galactic Orbit |

## Implementation notes

- `src/game/living-bubble-boss.ts`: custom procedural silhouette per boss personality; retains the shared animation and hit-state interface.
- `src/game/boss-system.ts`: unique ability metadata, warning, visual signature and target count per boss.
- `src/game/game.ts`: boss counterattack now reads the selected boss ability profile for its warning and target count. Existing board-side counterattack effect remains the current frost/marked-bubble mechanic; ability profiles do not claim to implement wholly new gameplay physics for each ability.
- `src/assets/sprites/boss-manifest-100.json`: updated visual identity and ability metadata.

All concepts are original design directions. This is not a legal guarantee of trademark or copyright clearance; review final names and artwork before commercial release.
