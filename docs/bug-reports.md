# Reports from the game

Under **Settings** the game has a line **Report a problem**. This page says what happens to a report, and how to set up the small service that turns it into an issue on GitHub.

## Two ways for a report

| | What the player does | What it needs |
|---|---|---|
| **By hand** | Writes in the game, goes on to GitHub, and sends a form there that is already filled in | A GitHub account of their own |
| **Directly** | Writes in the game and presses **Send** | The service below |

Without the service, every report goes the first way. With it, reports go directly, and the first way stays open if something fails.

A report holds what the player wrote, the version of the game, the place in it, the difficulty, the browser, and the keys if they were changed. The player sees all of that before sending. A saved game goes along only if they tick it.

## What the service does

It is one file, [`service/reports.ts`](../service/reports.ts), and runs on a free Cloudflare account. A web page cannot keep a secret, so the key to GitHub is only there.

| Danger | What it does |
|---|---|
| Somebody floods the repository | At most 5 reports a minute from one sender, 20 a minute from everybody, and 50 a day. It counts the day by asking GitHub |
| Reports from somewhere else | It answers only the address of the game, and only up to a fixed size |
| Text that calls people or hides links | It puts everything a player writes into a block of plain text |
| Somebody gets hold of the key | The key can only read and write issues, and only in this repository |

It keeps no texts and no addresses. Its log says only what went wrong, never what somebody wrote.

A page on another site cannot send reports, but a program that pretends to be the game can. The limits are there for that.

## Setting it up

It takes about 15 minutes and is done once. Both accounts must be yours.

**Never put the key into the repository, an issue or a chat.** It belongs in one place, which is step 3.

### 1. A GitHub App

The issues are written by an app and not in your name, because GitHub does not tell you about issues that you wrote yourself.

1. On GitHub, open **Settings → Developer settings → GitHub Apps → New GitHub App**.
2. Give it a name that nobody has yet, with at most 34 letters. Everybody sees it above each report.
3. As **Homepage URL**, enter the address of this repository.
4. Under **Webhook**, take away the tick at **Active**.
5. Under **Repository permissions**, set **Issues** to **Read and write**. Leave everything else as it is.
6. Choose **Only on this account**, then **Create GitHub App**.
7. Write down the **App ID** that is shown now. It is not a secret.
8. Create a **private key** on the same page. Depending on how GitHub looks for you, that is **Private keys → Generate a private key**, or **Credentials → Key pairs → New key**. A file that ends in `.pem` is downloaded. This is the key.
9. Choose **Install App**, then your account, then **Only select repositories**, and pick this one.

### 2. Cloudflare

1. Create a free account at [cloudflare.com](https://dash.cloudflare.com/sign-up).
2. Open **Workers & Pages → Create application**, choose GitHub, and allow it to see this repository.
3. Select the repository and enter:

| Field | Value |
|---|---|
| Project name | `dragon-curse-reports`, exactly like this |
| Production branch | `main` |
| Builds for other branches | off |
| Build command | leave it empty |
| Deploy command | `npx wrangler@4.177.0 deploy` |
| Root directory | `service` |
| Build watch paths | `service/*` |

4. Deploy it. From now on Cloudflare does that by itself whenever something in `service` changes.

### 3. The key

1. In Cloudflare, open the Worker `dragon-curse-reports`, then **Settings → Variables and Secrets → Add**.
2. Add two entries, both of the type **Secret**:

| Name | Value |
|---|---|
| `GITHUB_APP_ID` | The App ID from step 1 |
| `GITHUB_APP_KEY` | Everything in the `.pem` file, with its first and its last line |

3. Deploy, and then delete the `.pem` file from your computer. You can create a new key at any time.

### 4. See whether it works

Open the address of the Worker in a browser. It ends in `.workers.dev`.

- **"Ready. Reports become issues in …"**: everything is right.
- **"Not ready. …"**: it says what is missing.

### 5. Tell the game

Put the address into `REPORT_SERVICE` in [`src/game/presenters/report.ts`](../src/game/presenters/report.ts). The address is no secret. When that is online, send one report from the game and close the issue again.

## Looking after it

- **Being told about reports:** choose **Watch** on the repository, or at least **Custom → Issues**.
- **Finding them:** every one has the label [`from the game`](https://github.com/dirkharrington/dragon-curse/issues?q=label%3A%22from+the+game%22).
- **Stopping it for a while:** switch off the `workers.dev` address in the settings of the Worker. The game then offers the form on GitHub. A new deployment switches it on again, unless `workers_dev` in `service/wrangler.jsonc` is `false`.
- **Withdrawing the key:** delete it on the page of the GitHub App. If in doubt, uninstall the app from the repository, which ends everything at once. Then create a new key and put it into `GITHUB_APP_KEY`.
- **Another address for the game:** change `GAME` in [`service/wrangler.jsonc`](../service/wrangler.jsonc), or the service refuses its reports.

## Changing the service

Its tests are in `tests/unit/service` and need neither Cloudflare nor GitHub:

```bash
npx vitest run --project unit tests/unit/service --coverage.enabled=false
```

The service checks the size of every part of a report. The game must not send more than that: `MOST_WORDS` in `src/platform/reports.ts` and `LIMITS` in `service/reports.ts` belong together.
