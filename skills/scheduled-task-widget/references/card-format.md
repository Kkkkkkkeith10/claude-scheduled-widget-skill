# Card format

One card is one JSON object, posted to `POST /api/run`. The Worker trims each field to the length shown and ignores fields it doesn't know.

```json
{
  "taskId": "example-inbox",
  "task": "Inbox",
  "order": 2,
  "date": "2026-12-03",
  "ranAt": "2026-12-02T19:04:00Z",
  "duration": "3 min",
  "status": "ok",
  "headline": "3 emails need a reply and 2 need action.",
  "stats": [
    {"label": "Need a reply", "value": "3", "sub": "1 due Friday"},
    {"label": "To do", "value": "2", "sub": "Renew the domain"}
  ],
  "items": [
    {"title": "Send a quote to Acme Robotics", "source": "Acme Robotics", "why": "Asked for a price by Friday", "status": "action", "link": "https://…"}
  ],
  "usage": {"fiveHourPct": 12, "fiveHourResets": "Resets in 3 hr", "weeklyPct": 34, "weeklyResets": "Resets in 4 days", "modelPct": 41, "modelLabel": "Weekly · Opus", "checkedAt": "2026-12-02T19:04:00Z"}
}
```

| Field | Required | Notes |
|---|---|---|
| `taskId` | yes | Lowercase letters, digits and `-`, up to 60. Use the scheduled task's ID. |
| `date` | yes | `YYYY-MM-DD`, local date. `date` + `taskId` identify the card, so a re-run replaces it. |
| `task` | | The card and page name, up to 60. The widget Parameter matches this, lowercased. |
| `order` | | Page position on the board, 1 first. Without it, pages sort by name. |
| `ranAt` | | ISO time in UTC. Shown as "Updated 8:12 AM". |
| `duration` | | Free text, up to 20, e.g. `6 min`. |
| `status` | | `ok` or `failed`. A failed card shows in red. |
| `headline` | | One sentence, up to 300. |
| `stats` | | Up to 2 of `{label, value, sub}`. `value` is up to 12 characters, so keep it short: `10`, `$30`, `4/5`. |
| `items` | | Up to 20. Each has `title` (140), `source` (60), `why` (180), `status` and an optional `link`. |
| `items[].status` | | `action`, `warning`, `waiting` or `done`. Anything else counts as `done`. |
| `items[].link` | | Only `https://` links are kept. |
| `usage` | | Optional. The newest `checkedAt` across all cards is the one shown. Percentages are 0–100. |

## Writing good cards

- Put `action` items first, most urgent first. The widget shows the top few.
- `title` says what it is or what to do. `why` says the reason. Keep each under about 60 characters so they fit on one line.
- Add a `done` item for each decision worth knowing about, like what was skipped and why.

## Privacy

Cards leave your computer and anyone with your read link can see them. Don't put in email addresses, phone numbers, bank or card details, passwords, or links that contain account identifiers (for example Gmail links with `authuser=`). Company names and first names are usually fine.
