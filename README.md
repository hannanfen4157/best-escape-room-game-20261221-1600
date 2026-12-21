# best-escape-room-game-20261221-1600

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/hannanfen4157/best-escape-room-game-20261221-1600/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/hannanfen4157/best-escape-room-game-20261221-1600/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**The Cartographer's Vault** — a one-room escape game in a single frame.
You wake in a map-maker's vault whose door wears three different locks: a
chain that wants a brass key, a keypad bolt that wants four digits, and an
iron padlock that wants the heavy key sleeping in a tide-dial safe. The
digits are hidden in plain sight — stars gather over the four lighthouses
in the harbour painting, and the painting is counting. Behind the atlases
a screwdriver, in the plant pot a key, in the screwed-shut drawer a fuse
and a tide note ("7, then 2, then 9 — press its heart each time"), and a
dead keypad that only wakes once the fuse box is fed. Every step feeds the
next; a contextual hint ladder always points at the earliest unfinished
one, so the room is fair without ever being trivial.

Mouse to examine and use things (click an inventory item, then where it
belongs), keyboard for the keypad and dial, H hint, R restart, N sound,
Esc close. Timer, move counter, three lock plates on the door, an
inventory bar, synthesised clicks and clunks, and an escape into the
harbour dawn. Fully offline, no assets: the room, the painting and every
sound are drawn and synthesised in code. `main.ts` even play-tests itself —
it drives the game's own puzzle rules from locked door to escape before
handing in the dossier, so an unsolvable room can never be submitted.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand in / verify the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=daring-falcon-26-4680&utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
