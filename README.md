<p align="center">
<a href="https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95"><img src="https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg" alt="make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95"></a>
<a href="https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95"><img src="https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/jinsw96/lullock/rank.svg" alt="rank"></a>
<a href="https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95"><img src="https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/jinsw96/lullock/reward.svg" alt="reward"></a>
</p>

Entry for the [make.fun bounty](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) "Lullock: the bedtime puzzle that dims you to sleep".

# Lullock

A bedtime puzzle that dims you to sleep. One session: three slow rings, each with a bead of light
and a notch. Turn a ring with the arrow keys or by dragging it until its bead rests in the notch.
Each ring that settles darkens the room one shade and quiets the sound one step, and when the last
one settles the rings gather into a lamp and a slow breathing circle closes the evening. There is
no score, no timer and no way to fail.

## Run it

```
cd game && python3 -m http.server 8123
```

Then open <http://localhost:8123> in desktop Chrome. Keyboard: `←` `→` turn the chosen ring, `↑` `↓`
choose one. Mouse: drag a ring, or click it to choose it first.

## How the screenshots are made

Each picture is a real frame of the app, staged with `?shot=open|mid|breath|end&seed=1`, which
plays the game's own rules forward with a patient stand-in hand and stops at that moment. 1280×720,
no editing.

## Hand-in

`node main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to
`$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` with the house library in
`vendor/`, unchanged.

## Licence

MIT.
