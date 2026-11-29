# Sunday 29 November 2026 — The World in One Day

[![news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/bowxxx/news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/bowxxx/news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129)

A one-image summary of the world's news of **Sunday 29 November 2026**, drawn as a
newspaper front page: [https://make.fun/bounty/news-image-20261129](https://make.fun/bounty/news-image-20261129)

## The day

- **HERO — Spain votes.** A snap general election: 38.7 million voters choose all
  350 seats in the Congress of Deputies, 176 for a majority. The polls put
  Feijóo's People's Party first at about 31%, with the PP and Vox together
  projected above 176 seats.
- **Afghanistan.** A blast at a mining-explosives depot beside a school in
  Asadabad, Kunar, kills 10 and wounds 110, most of them children.
- **California.** A magnitude 5.0 earthquake off Manhattan Beach is felt across
  Los Angeles; no major damage reported.
- **Israel.** Netanyahu offers rival Eisenkot the first turn as prime minister in
  a unity rotation; coalition talks are set for today.
- **Davis Cup.** Spain beat Britain 2–0 in Bologna — Alcaraz stars — and reach
  the final.
- **Myanmar.** Witnesses report three days of airstrikes killed about 60 people,
  including 21 at a wedding in Moe Bye. *Not independently verified.*
- **OPEC+.** Ministers meet today to discuss 2027 supply.

## How it is made

`main.ts` (Node 22, standard library only) draws the whole front page itself:
a tiny raster canvas, a 5×7 bitmap font, spot illustrations (ballot box, poll
bars, burst, quake, talks, tennis ball, warning, barrel), and a from-scratch
PNG encoder. No network, no randomness, no clock — every run writes the same
bytes to `/output/entry.png`.

Run it with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Verification

- `entry.png` is 1024×1024, 21,476 bytes (limit 1 MiB)
- Two runs are byte-identical (sha256
  `7e09405df3b1598a792929f487349bc390ca504f16f12df66be119fc1400f4a6`)
- All PNG chunks validate (CRC checks pass; IDAT inflates to exactly
  1024 × (1 + 1024 × 3) bytes)

## License

MIT — see [LICENSE](LICENSE).
