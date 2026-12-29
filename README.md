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

### In every round

- Suzuka, dry, one flying lap at a time.
- Arrow keys only: gas, brake, left, right. Every key is fully down or fully up.
- No changes to the game's physics or the track.
- 20 laps per model, and every lap is reported, good or bad.
- A lap is clean with no wall contact, no reset, and never more than 0.1 s with all four wheels off the asphalt. Kerbs count as off.

### The key presses had to feel natural

The models had to drive the way a person can on a normal keyboard:

- **Human reactions:** a new steering decision only every 130-170 ms, never faster.
- **Human mistakes:** random errors in aim and pedal timing (noise 0.8), so no lap is perfect.
- **No hidden information:** the driver can't use tyre slip or anything else a player can't see.
- **No superhuman tricks:** Q2 spelled this out. No frame-perfect corrections, no instant countersteering, no rapid pulsing of the gas or brake, and no steering taps meant to be shorter than 50 ms.

Q2 also said a setup could be rejected if a person testing it found that it relied on unrealistic key presses.

### What changed from round to round

| | Q1: pure driving | Q2: garage challenge | Q3: open final |
|---|---|---|---|
| **Car setup** | Easy (Keyboard), the same for everyone, no changes | Own setup, within the garage's limits | Own setup, within the garage's limits |
| **Traction control** | As in the Easy setup | Off | Off |
| **ABS** | As in the Easy setup | Own choice | Own choice |
| **Shortest planned steering tap** | Not set | 50 ms | 50 ms |
| **Time to develop** | No limit in the brief | 15 minutes, official laps included | 12 minutes |
| **Looking at rivals' work** | Not covered in the brief | Not allowed | Allowed for Q1 and Q2 work, with credit |
| **Keyboard driver** | Supplied driver | Supplied driver; Claude's copy had one small change | The same original driver for everyone |
| **Official laps** | 20, seeds known beforehand | 20, seeds known beforehand | 20, hidden seeds drawn after everyone locked |
| **Clean laps needed** | No minimum in the brief | 15 of 20 | 15 of 20 |
| **What counts** | Best and middle clean lap, and the clean count | Fastest clean lap | Fastest clean lap |

A **seed** fixes the random mistakes in a lap. Hidden seeds mean nobody could prepare for the exact mistakes they would get.

Full rules: [Q1](rules/Q1.md), [Q2](rules/Q2.md), [Q3](rules/Q3.md).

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
