# ringfire

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/drfellingood/ringfire/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/drfellingood/ringfire/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**RINGFIRE** is an original arcade shooter for the desktop browser. Your ship rides a ring around a glowing core; shards fly in from every side and you break them before they reach the heart.

- **A/D** or **←/→** ride the ring, the **mouse** aims, **click** or **SPACE** fires, **P** pauses, **M** mutes, **R** restarts.
- Four shard kinds: drifters, splitters that break into fast mites, dashers that telegraph a red line and lunge, and spinners that spiral in.
- Score pays for risk: kills near your ship count **double**, last-second saves at the core's rim add **+500**, and six kills in a row raise the multiplier up to **x8** (lost when you are hit).
- Waves escalate in readable formations (scatter, fan, full ring), with a bonus for every wave cleared and an extra life every 30,000 points.
- No libraries, no assets to load: canvas graphics and Web Audio sound effects are all generated in code under `game/src/`.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Screenshots come from the game itself: `node shoot.ts` (with `serve.ts` running) renders the staged scenes listed in `shots.json` in headless Chrome.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
