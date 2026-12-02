---
name: scheduled-task-widget
description: Put the user's Claude scheduled tasks on their iPhone home screen. Sets up a private Cloudflare Worker, a Scriptable widget and a full-screen board, then adds a last "post a card" step to the scheduled tasks they pick, so each run shows what it did, what it decided and what is left for them, plus their Claude usage. Use when the user wants scheduled-task results, a morning brief or Claude usage on their phone or home screen, asks for a widget for their scheduled tasks, or wants to add a task to, remove one from, or change that widget.
---

# Scheduled task widget

You set up three things that work together:

1. **A Cloudflare Worker** (free tier) that stores one card per task run. Writing needs a write key that stays on the computer. Reading needs a read key that only the phone has.
2. **A Scriptable widget** on the iPhone, plus a full-screen board page with one page per task and a Claude usage page.
3. **A last step in each chosen scheduled task** that builds the card and posts it with `post.sh`.

All the code is in `template/` next to this file. The card format is in `references/card-format.md`, and how to choose what goes on a card is in `references/designing-cards.md`.

## What only the user can do

Tell the user up front that they will need to:

- click **Allow** on the Cloudflare sign-in page, which `setup.sh` opens (they need a free Cloudflare account);
- install **Scriptable** on their iPhone and add the widget (the install page walks them through it);
- press **Run now** once on each task, because the first run may stop to ask permission to run `post.sh`.

Never type passwords, keys or tokens into a website, and never print the contents of `keys.env`.

## Steps

### 1. Pick the tasks

- List the scheduled tasks (`list_scheduled_tasks`). If there are none, say so and stop: this skill adds to existing tasks.
- Ask which tasks go on the phone, and a short card name for each: one word, like `Jobs` or `Inbox`. The name is the page title, and lowercased it is the widget Parameter. Also ask the page order.
- Read each chosen task's `SKILL.md` (the `path` from the listing) so you know what it produces.

### 2. Install the board

- Install folder: `~/.config/claude-daily-brief` unless the user wants another one. If you use another, replace that path in `card-step.md` and in the step you add to each task.
- If the folder already exists, keep `keys.env` and `worker/wrangler.toml`. Copy the template files over the rest only after the user agrees. Otherwise copy all of `template/` into it.
- Run `chmod 700` on the folder and on `setup.sh` and `post.sh`.
- Run `setup.sh` in the user's terminal so they can see it and answer prompts. Use the terminal tool if you have one, or ask them to run it. Add `--demo` if they want two example cards to try the widget before any task has run.
  - Not signed in: a browser opens. The user clicks Allow.
  - First Worker on the account: Wrangler may ask them to pick a `workers.dev` subdomain.
  - More than one Cloudflare account: Wrangler asks which one to use.
- When it finishes it prints the install link and a QR code, and copies the link to the clipboard. `keys.env` now holds `BOARD_URL`, `WRITE_KEY` and `READ_KEY`.

### 3. Design each card

Follow `references/designing-cards.md`. For each task decide:

- the **two stats**: the two numbers the user would ask about first;
- what becomes an **item**, and its status (`action`, `warning`, `waiting` or `done`);
- the **source** text and any **links**.

Keep private data off the card. See the Privacy section of `references/card-format.md`.

### 4. Add the posting step to each task

- Back up the task's `SKILL.md` first: `cp SKILL.md SKILL.md.bak-YYYY-MM-DD`.
- Write the step for this task, in this shape:

  ```text
  Post the card: read ~/.config/claude-daily-brief/card-step.md and follow it, with taskId "<task id>", task "<Card name>" and order <n>. Stats: [{"label": "...", "value": "<...>", "sub": "<...>"}, {"label": "...", "value": "<...>", "sub": "<...>"}]. Items: <which results become which status, with sources and links>.
  ```

- Put it after the task's real work. If the task ends with a "final message" step, keep that step last and add "and whether the card posted" to it. If the task has a step that stops on failure, change it so the run still posts a card with status `failed`.
- Show the user the new step for each task and get their OK before saving. Then call `update_scheduled_task` with the **full** prompt: the old prompt with only the new step added. Don't change anything else in the task, such as its schedule, title or model.

### 5. Get it on the phone

- Give the user the install link. If the terminal's QR code is hard to see, make a PNG of the link and send it.
- The install page covers: installing Scriptable, **Add to Scriptable** (or **Copy** and paste into a new script), and adding the widget.
- Explain the pages:
  - an empty widget **Parameter** shows an overview of every task;
  - a card name (for example `inbox`) or `usage` shows only that page;
  - several widgets dragged on top of each other make a stack you swipe through.
- Widgets can't scroll, which is an iOS limit. Tapping a widget opens the full-screen board on that page. The board can be added to the home screen as an app: Share, then Add to Home Screen.

### 6. Test

- Ask the user to press **Run now** on one task and approve the permission prompt. Starting a run yourself may be blocked, and the user should see the prompt anyway.
- When the run ends, check the card arrived without printing the key:

  ```bash
  cd ~/.config/claude-daily-brief && . ./keys.env && curl -s "$BOARD_URL/api/board" -H "Authorization: Bearer $READ_KEY" | head -c 600
  ```

- Tell the user what you checked and what you couldn't, for example the widget on their phone.

## Changing things later

| The user wants | Do this |
|---|---|
| Another task on the phone | Steps 1, 3 and 4 for that task only. |
| A task off the phone | Remove its "Post the card" step. Its old cards expire after 60 days. |
| Different stats or items | Edit that task's "Post the card" step. |
| A new look | Edit `worker/src/` in the install folder and run `setup.sh` again. On the phone, open the install page and add the script again. |
| A new key | Delete the `WRITE_KEY` and `READ_KEY` lines from `keys.env`, run `setup.sh`, and reinstall the widget script. The old phone link stops working. |
| Remove everything | Confirm first: this deletes their cards. Run `npx wrangler delete` in `worker/` and `npx wrangler kv namespace delete --namespace-id <KV_ID>`, take the step out of each task, then delete the folder. |

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| `post.sh` returns 401 | The write key in `keys.env` doesn't match the Worker. Run `setup.sh` again. |
| `post.sh` returns 400 | The card JSON is invalid, or `date` or `taskId` is missing or malformed. The error message says which. |
| The board says "Couldn't load" | The link is missing `?k=` or has the wrong key. Open the install link again. |
| The widget shows "Can't reach your board" | The phone is offline, or the read key changed. Reinstall the script from the install page. |
| The widget doesn't update | iOS decides when widgets refresh. Opening Scriptable or the board usually helps. |
| No card after the scheduled time | The computer was asleep or the Claude app was closed. Look at the task's run history. |
| A task waits for approval every run | Approve `post.sh` permanently when the run asks, or add an allow rule for it in that task's permissions. |
