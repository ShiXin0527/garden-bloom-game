# 🌱 Garden Bloom — A Gardener's Year

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ShiXin0527/garden-bloom-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ShiXin0527/garden-bloom-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An entry for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

**Garden Bloom** is an original 2D gardening game, drawn entirely in code on a
canvas — no images, no audio files, no network requests. You run a small garden
for one year: 28 days across four seasons, 12 beds, four crops, and a purse to
fill before winter ends.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). Keyboard and mouse.

- **Plant** — pick a seed (keys `1`–`4` or click a row in the seed shop), then
  click an empty bed. Seeds cost coins.
- **Water** — pick up the watering can (`Q`) and click a bed. Moist soil grows
  crops overnight, and moisture carries between days. Rain sometimes does the
  watering for free.
- **Harvest** — click a ripe crop to pick it into the basket, then sell it all
  (`S` or the Sell button).
- **End the day** — `N`, `Space`, or the End Day button. Crops on moist soil
  grow a day; dry soil stalls them.

## The choices that matter

| Crop | Grows in | Seed | Sells for |
|------|----------|------|-----------|
| Lettuce | 1 day | 3c | 8c |
| Carrot | 2 days | 6c | 16c |
| Tomato | 3 days | 10c | 30c |
| Pumpkin | 5 days | 16c | 55c |

Each season doubles one crop's price — Spring lettuce, Summer tomato, Autumn
pumpkin, Winter carrot. Fast crops pay quick and small; slow crops tie up a
bed for most of a season but pay far more. Plant for the season, not just
today.

## Layout

```
game/
  index.html    page shell
  styles.css    page shell styling
  main.js       boot + frame loop
  state.js      game state (beds, coins, inventories)
  crops.js      crop catalogue + growth stages
  calendar.js   seasons, day math, season sell bonus
  beds.js       plant / water / harvest / buy / sell / end day
  render.js     all canvas drawing (beds, plants, can, panels)
  input.js      mouse + keyboard
  audio.js      synthesised WebAudio effects
```

## Development

Serve `game/` locally and open it in desktop Chrome. Screenshots live in
`screenshots/` (the first by name is the cover). The entry program is
`main.ts` (Node 22, standard library only): it copies `game/` and
`screenshots/` to `/output` (`MAKEFUN_OUTPUT_DIR` outside the grader) and
writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
