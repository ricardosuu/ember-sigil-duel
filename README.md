# Ember Sigil Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/ricardosuu/ember-sigil-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/ricardosuu/ember-sigil-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete, original turn-based card battler that runs offline in desktop Chrome
from static files. Open `game/index.html` and play with mouse and keyboard —
no build step, no network requests, no external assets.

## How to play

You duel **Vex, the Ash Oracle**. Both duelists start at **30 Life**. Reduce the
opponent to 0 Life to win; if your Life reaches 0, you lose.

- **Energy:** you gain 3 energy each turn (unspent energy does not carry over).
  Every card shows its energy cost in the gold gem at its top-left.
- **Play cards:** click a card in your hand (or press `1`–`7`) to play it if you
  can pay its cost. Creatures enter your board row; spells resolve at once.
- **Attack:** click one of your ready creatures, then click an enemy creature or
  the enemy portrait. Creatures cannot attack the turn they are played unless
  they have **Rush**. Attacking a creature deals damage both ways.
- **Sigils:** four suits told apart by colour and shape — Flame ▲, Tide ●,
  Thorn ◆, Star ★. Playing two cards of the same sigil in one turn triggers a
  **Sigil Combo** bonus (extra damage, shield, healing, or a drawn card).
- **Draw & discard:** draw 1 card at the start of your turn. Hand limit is 7;
  excess cards are discarded. If your deck runs out, you take fatigue damage.
- **End turn:** press the End Turn button or `Space` / `E`. Vex then plays her
  turn with a readable AI: she summons, buffs, removes your biggest threat,
  and strikes your portrait when the board is clear.
- **Difficulty:** pick Casual, Duelist, or Oracle on the title screen. Higher
  difficulty gives Vex more Life, smarter targeting, and stronger draws.

Card text uses keywords: **Rush** (attack immediately), **Guard** (enemies must
attack this first), **Shield** (absorbs damage), **Heal**, **Draw**, and
**Blast** (direct damage). Attack is the red sword number, Health the green
heart number, both large on every card.

Sound effects are synthesized live with WebAudio — no audio files. Press `M`
to mute, `R` to restart after a game ends.

## Layout

- `game/index.html` — the whole game (inline CSS/JS, zero network references)
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (title, battle, victory, defeat)

## Run it

```sh
node main.ts
# or just open game/index.html in desktop Chrome
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=dmbxhkt9&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>

## License

MIT — see `LICENSE`.
