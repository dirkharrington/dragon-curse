# Reporting a mistake

Found something that is wrong, or somebody who is stuck? [Open an issue](https://github.com/dirkharrington/dragon-curse/issues/new) and say:

1. **What you did**, and where in the game.
2. **What happened**, and what should have happened.
3. **What you play on**, for example "Safari on an iPhone 14".
4. **The difficulty**, if it happened in a battle and is not Normal. A saved game does not contain it.
5. **Your keys**, if you have chosen your own and it has to do with them. The title screen says which they are.

A picture of the screen helps. So does one of the two things below, because then others can see the same mistake.

## A saved game

Best for almost everything. Save as close before the mistake as you can, choose **Export** under Save, and paste the text into the issue. Put a line with three backticks before it and after it, so that it stays as it is.

An exported game holds the state of the dice as well. Whoever brings it back with **Import** and does the same things on the same difficulty sees the same things: the same creatures, the same blows, the same mistake.

It holds nothing about you: only what has happened in the game, how long you have played, and when you saved.

## A game with a number

For mistakes near the beginning. Put `?seed=7` behind the address of the game, or any other whole number, and choose **New Game**. Everybody who does the same gets the same dice:

<https://dirkharrington.github.io/dragon-curse/?seed=7>

Then write down the number and the way you took.

## Before you report

- **Load the game a second time.** The first visit after an update still shows the old version, and the mistake may be gone in the new one.
- **If the page says that the game could not start**, check the connection and try again. If that does not help, say in the issue which browser it is, and which version.
- **If a boss is too strong**, that is probably not a mistake. The [player guide](player-guide.md#getting-better) may help, and so may [another difficulty](player-guide.md#easier-or-harder). There is also the [walkthrough](secrets-and-walkthrough.md), which gives everything away.

## If you repair it yourself

A mistake in the rules begins with a test that fails because of it. `fromTransfer` in `src/game/presenters/saves.ts` opens an exported game, and [the robot](testing.md#the-robot) can go on from there, in a browser or without one.
