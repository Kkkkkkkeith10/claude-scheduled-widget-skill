# Scheduled task widget: a Claude skill

Ask Claude to **"put my scheduled tasks on my phone"**, and this skill sets it all up. Your Claude scheduled tasks each post a card when they finish: what they did, what they decided and what is left for you. The cards show up in an iPhone widget and on a full-screen board, along with your Claude usage.

![The board: one page per task, plus Claude usage](docs/board.png)

The skill:

1. lists your scheduled tasks and asks which ones go on your phone;
2. deploys a private Cloudflare Worker (free tier) with `setup.sh`, so you only click Allow on the Cloudflare sign-in;
3. works out two headline numbers and an item list for each task, and adds a "post the card" step to it after you approve the change;
4. gives you a QR code that opens an iPhone setup page for the [Scriptable](https://scriptable.app) widget;
5. helps you test it with one **Run now**.

The code it installs is the same as [claude-daily-brief](https://github.com/Kkkkkkkeith10/claude-daily-brief), which you can also set up by hand.

## Install

### As a Claude Code plugin

```text
/plugin marketplace add Kkkkkkkeith10/claude-scheduled-widget-skill
```

```text
/plugin install scheduled-task-widget@scheduled-task-widget
```

### As a plain skill

Copy the skill folder into your personal skills folder:

```bash
git clone https://github.com/Kkkkkkkeith10/claude-scheduled-widget-skill /tmp/stw && cp -R /tmp/stw/skills/scheduled-task-widget ~/.claude/skills/
```

Then ask Claude: *"Put my scheduled tasks on my iPhone home screen."*

## What you need

- The Claude desktop app with at least one scheduled task
- Node.js, for `npx wrangler`
- A free Cloudflare account
- An iPhone with Scriptable (free)

## What's inside

| Path | What it is |
|---|---|
| `skills/scheduled-task-widget/SKILL.md` | The steps Claude follows |
| `skills/scheduled-task-widget/references/designing-cards.md` | How to choose the stats and items for each kind of task |
| `skills/scheduled-task-widget/references/card-format.md` | The card JSON format, and privacy rules |
| `skills/scheduled-task-widget/template/` | The Worker, board, widget, `setup.sh` and `post.sh` that get installed |

## Privacy

- Cards are stored in your own Cloudflare account.
- Reading needs a random key that only your phone link has. Posting needs a second key that stays on your computer, in `keys.env`, which is never committed or printed.
- The skill tells tasks to keep email addresses, phone numbers, bank details and account-specific links off cards.

## Limits

- Scheduled tasks run only while your computer is awake and the Claude app is open.
- iOS widgets can't scroll, and iOS decides when they refresh. Tap the widget for the full board.

## Licence

MIT
