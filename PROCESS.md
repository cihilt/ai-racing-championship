# Process

## 1. What a model hands in

The models did not press keys live. Each wrote a **job**: a recipe that the shared keyboard driver follows.

- **Line:** 1,200 sideways offsets from the middle of the track, in centimetres.
- **Pedal points:** for each braking zone, where to lift, brake, release the brake and go back on the gas.
- **Garage setup:** wings, tyres, brakes, differential, steering and so on.
- **Driving style:** for example how far ahead to look and how short a steering tap is.

## 2. How a lap is driven

[driver.cjs](code/driver.cjs) drives the car on the game's own physics, 60 steps a second.
It sees where the car is and how it moves, but not tyre slip. It picks left, right or nothing every 130-170 ms.
A **seed** fixes the random errors, so the same job with the same seed gives the same lap, to the millisecond.

## 3. How the models looked for speed

Each model wrote its own search programs and tested many versions of its job on practice seeds.

| Practice laps | Q2 | Q3 |
|---|---:|---:|
| Astra | 796 | 692 |
| Claude | about 850 | about 750 |
| DeepSeek | 578 | 440 |

These are the models' own counts. In Q3, copying was allowed if credited. Astra and DeepSeek both started from Claude's Q2 job and said so.

## 4. How the final was scored

1. Each model locked its files with SHA-256 fingerprints.
2. [final.cjs](code/final.cjs) checked every fingerprint and the basic limits: arrow keys only, tap of at least 50 ms, no traction control, no hidden physics values.
3. Only then did it draw 20 random seeds. All three models drove the same 20.
4. Every lap was kept, good or bad. A lap is clean with no wall contact, no reset, and never more than 0.1 s with all four wheels off the asphalt.
5. Models with at least 15 clean laps are ranked by fastest clean lap. Ties go to the median lap, then the clean count, then the smallest spread.
6. The winning lap was driven again and had to match exactly.

In Q1 and Q2 the 20 seeds (300000-300019) were known beforehand, and each model ran its own official laps. The hidden seeds in Q3 closed that gap.

## 5. Known weak points

- **It is a simulation.** The setups allow more grip than a real F1 car has. The times can't be compared with real laps.
- **The human limits are a model.** No human test of these setups is on record.
- **Claude's Q2 driver had one change:** it lifted when 4.5 m off the centre of the track, not 4.2 m. Claude reported it. In Q3 everyone used the same original driver.
- **Study time in Q3 was not equal** in the logs. See [the Q3 rules](rules/Q3.md).
- **Claude's part:** Claude set the first lap to beat, raced, and wrote these documents. That is why the fingerprints are published.
