# Designing a card

A card answers, in five seconds: did it run, what are the numbers, and what do I need to do?

## The two stats

Pick the two numbers the user would ask about first. The first shows in green and is usually "how much is waiting for me". The second is the next most useful number, or the most important single item.

- `value`: up to 12 characters, so keep it short, like `10`, `$120`, `4/5` or `3 days`. Don't put a sentence here.
- `label`: what the number counts, like "Bids to send" or "Need a reply".
- `sub`: one short fact that gives context, like "1 due Friday" or "4 new · 6 carried over".

## Items

Up to 10 per card. The widget shows the first few, so order matters: `action` first, most urgent first.

| Status | Use for |
|---|---|
| `action` | Something the user must do: reply, send, approve, decide, fix. |
| `warning` | A risk, a deadline soon, something suspicious, or a step that failed. |
| `waiting` | The ball is in someone else's court, but the user should know. |
| `done` | Something Claude did, or decided not to do. Include the reason in `why`. |

- `title`: what it is or what to do, under about 60 characters. Start with a verb when it's an action: "Send the Acme quote".
- `source`: who or where, under about 25 characters, like "Acme Robotics", "Daily list" or "GitHub · 3 checks".
- `why`: the reason, under about 60 characters. This is where the decision goes: "Best fit today, only 6 bids".
- `link`: only if it helps the user act, and only `https://`. Leave out links that contain account IDs or email addresses.

Add one `done` item for the run itself ("Scanned 1,240 jobs", "Checked 48 emails") so the user can see it ran even on a quiet day.

## Common task types

| Task | Stat 1 | Stat 2 | Items |
|---|---|---|---|
| Inbox triage | Need a reply | To do | Replies and actions → `action`; deadlines and suspicious mail → `warning`; threads where the user wrote last → `waiting`; what was ignored → `done` |
| Job or lead scan | Bids to send | Top bid | Best leads → `action` with links; risky leads → `warning`; "Scanned N" → `done` |
| PR or CI watcher | PRs need you | Failing checks | Reviews requested → `action`; red builds → `warning`; PRs waiting on others → `waiting`; merged → `done` |
| Research or news digest | New items | Must read | Must-reads → `action` with links; claims to double-check → `warning`; the rest → `done` |
| Monitoring or uptime | Alerts | Uptime | Incidents → `action` or `warning`; recovered → `done` |
| Finance or bills (no account numbers) | Bills due | Due soonest | Bills due this week → `action`; unusual charges → `warning`; paid → `done` |

## A failed run

If the task's real work fails, still post a card:

- `status`: `"failed"`;
- `headline`: what failed, in one plain sentence;
- one `warning` item that says what the user should check.

A quiet card is better than no card. Otherwise the user can't tell "nothing happened" from "it didn't run".
