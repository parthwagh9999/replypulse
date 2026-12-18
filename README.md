# ReplyPulse — Zero-Login Sent-Mail Follow-Up Nudger

> Tracks sent emails and open loops locally with business-day math, due-today alerts, and 1-click warm follow-up scripts—zero OAuth.

**Manifest V3 (`v1.0.0`)** · Local-First · Zero Login · Zero Tracking

![ReplyPulse Preview](docs/preview.png)

## What It Can Do (Screenshots)

| 1. Follow-Up Radar | 2. Scheduled Follow-Up Queue |
| :---: | :---: |
| ![1. Follow-Up Radar](docs/01-overview.png)<br>_Clean input panel to track threads awaiting replies across email or apps._ | ![2. Scheduled Follow-Up Queue](docs/02-action.png)<br>_Tracks contacts, subjects, and overdue/due countdown badges._ |

| 3. Instant Polite Nudge | 4. Mark Replied & Reset Form |
| :---: | :---: |
| ![3. Instant Polite Nudge](docs/03-controls.png)<br>_Generates ready-to-paste follow-up nudge templates in one click._ | ![4. Mark Replied & Reset Form](docs/04-result.png)<br>_Check off replied items cleanly and clear the quick entry form._ |

## Overview
Zero-login follow-up reminder tracker for sent emails with business-day math and warm nudge scripts. Built using `Toolbar Action Popup, Background Service Worker` with `chrome.storage.local` persistence and zero external dependencies.

## Features
- 1-click **Track Active Tab** reading Gmail & Outlook subjects, recipients, and thread URLs directly from the active tab
- Weekend-smart business-day scheduling (`1d` / `2d` / `3d` / `5d` / `7d` or custom date) normalized to 9:00 AM
- Active / Completed tabs with `+1d` / `+3d` snooze, reopen, Clear Form, Clear Completed, and Clear All
- Toolbar due-today badge & desktop notifications (click notification to jump directly to the thread)
- 1-click Warm Follow-Up Starter Script copy tailored to recipient — zero OAuth login & 100% private

## Reset & Data Controls
Dedicated recovery and reset actions are built into the UI so you can clear state cleanly at any point:

- `Clear Form`
- `Clear Completed`
- `Clear All`

## Permissions & Privacy
**Permissions declared in `manifest.json`:** `storage, alarms, notifications, activeTab, scripting, clipboardWrite`

- **`storage`**: Persists user preferences, rules, and local data inside `chrome.storage` without external servers.
- **`alarms`**: Schedules periodic background timers and non-blocking reminders cleanly under Manifest V3.
- **`notifications`**: Displays local desktop reminder notifications with interactive action buttons.
- **`activeTab`**: Grants temporary access to the currently active tab solely upon explicit toolbar or shortcut invocation.
- **`scripting`**: Injects local styles or reader/helper scripts into pages when requested.
- **`clipboardWrite`**: Copies formatted text, citations, markdown, or images cleanly to the system clipboard.

All data stays inside your browser profile. See [PRIVACY.md](PRIVACY.md).

## Install Locally (Developer Mode)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/parthwagh9999/replypulse.git
   ```
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the cloned `replypulse` folder.

## Project Structure
```text
replypulse/
.gitignore
LICENSE.md
PRIVACY.md
README.md
background.js
manifest.json
docs/
  preview.png
  01-overview.png
  02-action.png
  03-controls.png
  04-result.png
icons/
  icon128.png
  icon16.png
  icon48.png
popup/
  popup.css
  popup.html
  popup.js
```

## License
Source-Available for **Personal, Non-Commercial Use Only**. See [LICENSE.md](LICENSE.md).
