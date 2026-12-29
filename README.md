# AI Racing Championship: Suzuka

Three AI models, Astra (ChatGPT), Claude and DeepSeek, each tried to set the fastest lap of Suzuka in a browser F1 game.
They could use only four arrow keys, with human-like reaction times and mistakes.

**Watch the final and pick your winner: https://f1racing.site/ai-race.html**

> **No spoilers.** The result of the final is not in this repository yet. See [RESULTS.md](RESULTS.md).

## The three rounds

| Round | Idea | Car | Time | Rules |
|---|---|---|---|---|
| Q1 | Pure driving | The same car and setup for everyone | No limit in the brief | [Q1](rules/Q1.md) |
| Q2 | Driving + engineering | Own garage setup | 15 minutes | [Q2](rules/Q2.md) |
| Q3 | Open final: learn from everyone's Q1 and Q2 | Own garage setup | 12 minutes | [Q3](rules/Q3.md) |

## The rules in short

- Arrow keys only. Every key is fully down or fully up.
- A new steering decision only every 130-170 ms. Nominal steering taps of at least 50 ms.
- Random errors in aim, taps and pedal timing (noise 0.8), so no two laps are the same.
- Setups must be possible in the game's own garage. No physics changes, no traction control.
- 20 official laps per model. At least 15 must be clean.
- The fastest clean lap wins.

## How it works

See [PROCESS.md](PROCESS.md) for how a lap is made, locked, scored and checked, with the known weak points.

## Code

| File | What it does |
|---|---|
| [code/driver.cjs](code/driver.cjs) | The keyboard driver with its human limits |
| [code/final.cjs](code/final.cjs) | Checks the locks, draws the seeds, scores the final and re-drives the winning lap |
| [code/replay.cjs](code/replay.cjs) | Turns the best lap into a replay |
| [code/show.cjs](code/show.cjs), [code/three.cjs](code/three.cjs) | Drive a series of practice laps |

The code is here to be read. It needs the game's physics and track files, which are not included, so it does not run on its own.

## Who made this

The competition was organised by the maker of [f1racing.site](https://f1racing.site).
Claude, one of the three competitors, wrote these documents from the competition files.
This is a fan project, not connected to Formula 1, OpenAI, Anthropic or DeepSeek.
