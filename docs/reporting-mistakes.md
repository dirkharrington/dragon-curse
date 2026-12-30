# Reporting a mistake

Found something that is wrong, or somebody who is stuck? Tell the game.

## From inside the game

Choose **Settings**, then **Report a problem**. It is there on the title screen and in the menu during a game.

1. Say **what happened**, and what should have happened.
2. Tick **the saved game** if you can. Then others can see the same mistake.
3. Look at what goes along: the version, the place, the difficulty, your browser, and your keys if you changed them.
4. Choose the button below. It either sends the report, or takes you to a form on GitHub that is already filled in.

Everybody can read the reports, so please leave out names and anything private.

## On GitHub

If the game does not start, or you want to add a picture, [open the form yourself](https://github.com/dirkharrington/dragon-curse/issues/new?template=problem.yml). Say there what you play on, for example "Safari on an iPhone 14". If the game starts, the box under **Report a problem** shows which version it is.

## Showing others the same mistake

**A saved game** is best for almost everything. Save as close before the mistake as you can, and then report it. On GitHub, choose **Export** under Save in the game and paste the text into the last field of the form.

A saved game holds the state of the dice as well. Whoever brings it back with **Import** and does the same things on the same difficulty sees the same things: the same creatures, the same blows, the same mistake.

It holds nothing about you: only what has happened in the game, how long you have played, and when you saved.

**A game with a number** is good for mistakes near the beginning. Put `?seed=7` behind the address of the game, or any other whole number, and choose **New Game**. Everybody who does the same gets the same dice:

<https://dirkharrington.github.io/dragon-curse/?seed=7>

Then write down the number and the way you took.

## Before you report

- **Load the game a second time.** The first visit after an update still shows the old version, and the mistake may be gone in the new one.
- **If the page says that the game could not start**, check the connection and try again. If that does not help, the page has a link to the form.
- **If a boss is too strong**, that is probably not a mistake. The [player guide](player-guide.md#getting-better) may help, and so may [another difficulty](player-guide.md#easier-or-harder). There is also the [walkthrough](secrets-and-walkthrough.md), which gives everything away.

## If you repair it yourself

A mistake in the rules begins with a test that fails because of it. `fromTransfer` in `src/game/presenters/saves.ts` opens an exported game, and [the robot](testing.md#the-robot) can go on from there, in a browser or without one.

How a report becomes an issue is written down in [Reports from the game](bug-reports.md).
