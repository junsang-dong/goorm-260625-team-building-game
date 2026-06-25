<p align="center">
  <img src="assets/images/LogoTitle-s.png" alt="Forest Team Shuffle" width="520" />
</p>

# Forest Team Shuffle

> Game-like random team building for education and workshops

**Forest Team Shuffle** is a static mini-game that turns roster uploads into a playful team assignment experience. Open `index.html` in a browser — no server required.

**Repository:** [junsang-dong/goorm-260625-team-building-game](https://github.com/junsang-dong/goorm-260625-team-building-game)

---

## Quick Start

1. Clone or download this repository.
2. Open `index.html` in a modern browser.
3. Upload a roster file (TXT, CSV, or Markdown).
4. Choose group count (4–6) and a theme.
5. Click **Build Teams** and watch the card-drop animation.

### Roster format examples

**TXT**

```text
Alice
Bob
Charlie
...
```

**CSV**

```csv
name
Alice
Bob
Charlie
```

---

## Features

| Area | Description |
|------|-------------|
| File input | TXT, CSV, Markdown parsing via PapaParse / Marked |
| Validation | Trim, dedupe, empty-line removal; 20–30 participant limit |
| Shuffle | Fisher–Yates randomization + balanced team distribution |
| Themes | Sailing, Space, Forest, Animal Crossing Style, AI, Pirate, Nations |
| Animation | GSAP card drop with rotation, wobble, and landing bounce |
| Buckets | Click a team bucket to open a detail modal |
| Export | Copy to clipboard, download CSV or Markdown |
| Persistence | LocalStorage for roster, settings, and last results |

---

## Project Structure

```text
forest-team-shuffle/
├── index.html          # App shell and layout
├── style.css           # Fantasy forest UI styling
├── app.js              # Parsing, shuffle, animation, export logic
├── assets/images/      # Background and UI artwork
├── exports/            # Download target folder (runtime exports use Blob)
└── README.md
```

---

## Tech Stack

- HTML5, CSS3, JavaScript (ES6)
- [GSAP](https://greensock.com/gsap/) — card animations
- [PapaParse](https://www.papaparse.com/) — CSV parsing
- [Marked](https://marked.js.org/) — Markdown parsing
- LocalStorage — session persistence
- Google Fonts — `MedievalSharp` for the title

---

## UI & UX Highlights

- **Header team-build panel** — Groups, theme, and Build Teams button directly under the title
- **Fantasy forest background** — `BGFantasyForest.jpg` applied as one continuous backdrop on the game stage
- **Transparent control areas** — Team-build, upload, and footer panels use transparent backgrounds
- **Post-animation reveal** — Bucket member names appear only after all cards finish falling
- **Bucket sizing** — Height tuned for up to 6 members without scrollbars
- **English UI** — Labels, status messages, and alerts default to English
- **Build Teams button** — Dark green gradient, white text, sized for prominence without overpowering the layout
- **Footer** — Build date, [Jay.NextPlatform](https://nextplatform.net) + Cursor, and stack info

---

## Bug Fixes & Refinements

| Issue | Resolution |
|-------|------------|
| Member names visible before animation finished | Added `revealMembers` state; buckets stay empty until animation completes |
| Modal / View All usable mid-animation | Blocked with user feedback until `revealMembers` is true |
| Sky and grass showed as split backgrounds | Moved background image to `.game-stage` for a single seamless forest scene |
| Gradient overlay washed out artwork | Removed semi-transparent overlays so the original image shows through |
| Bucket scrollbar with 6 members | Increased bucket `min-height` and list area; set `overflow: hidden` |
| Mixed Korean/English after localization | Converted remaining modal strings (`Close`, `Team Details`) to English |
| Team count change showed stale member lists | Re-render buckets on group/theme change and reset groups on new upload |

---

## Validation Rules

- **Minimum:** 20 names
- **Maximum:** 30 names
- Duplicate names are removed automatically (warning shown)
- Header row `name` in CSV is ignored

### Distribution example

25 participants, 4 teams → **7 / 6 / 6 / 6**

---

## Developer

- **Jay.NextPlatform** — [nextplatform.net](https://nextplatform.net)
- Built with **Cursor**

**Build:** 2026.06

---

## License

Educational / workshop use. Asset files in `assets/images/` are part of this project bundle.
