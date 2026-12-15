# The register of court experts, retold

An interactive page about Lebanon's register of court experts, bankruptcy trustees and
preventive-settlement supervisors, built from the Gherbal Initiative's open-data dashboard
(https://elgherbal.org/en/dashboards/experts) and the Official Gazette pages it is read from.

Built with **React 18 + Vite**. No other runtime dependencies.

## Run it locally (VS Code)

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

Other commands:

| Command           | What it does                                  |
| ----------------- | --------------------------------------------- |
| `npm run build`   | Builds the production site into `dist/`       |
| `npm run preview` | Serves the built `dist/` folder to check it   |

## Deploy to Vercel

1. Push this folder to a GitHub repository (the `.gitignore` already skips `node_modules` and `dist`).
2. In Vercel, **Add New → Project**, import the repository.
3. Vercel detects Vite automatically: build command `npm run build`, output directory `dist`. Click **Deploy**.

Or from the terminal: `npm i -g vercel`, then `vercel` in this folder.

## Project structure

```
public/
  data.json              All register data (names, changes, decisions, sprite index)
  sp/0.jpg … sp/75.jpg   The 910 scanned Gazette pages, packed 12 per image (see utils/gazette.js)
src/
  main.jsx               Entry point
  App.jsx                Page layout, dialog state, and the link from the dot field to the search
  styles/global.css      All styles (Monaqasa theme)
  constants/labels.js    English labels for the Arabic values, governorate order/colours, event kinds
  utils/format.js        Number/date formatting, Arabic name normalisation, label helpers
  utils/gazette.js       Cutting a page out of its sprite, links to eljaride.org
  hooks/useRegisterData.js   Loads data.json (with progress) and turns rows into readable objects
  hooks/usePageEffects.js    Click ripple, scroll-in reveal, active nav section, first-visible trigger
  context/DialogContext.jsx  openDecision() / openPerson() available to every component
  components/
    Header.jsx           Navy strip, sticky nav, hero with the 2010 Gazette page, key figures
    crowd/               "Every dot is a name": section, canvas engine, the five groupings
    YearsSection.jsx     1945–2026 timeline and the dealt-out decision cards
    BranchesSection.jsx  Branch mosaic with expanding tiles
    MovesSection.jsx     Strike-offs, transfers, corrections and additions, with replay animations
    FinderSection.jsx    Search across all names
    ArchiveSection.jsx   Table of all 372 decisions
    MethodSection.jsx    Method notes and footer
    Dialogs.jsx          Gazette page viewer and "Where this name was printed"
    Shared.jsx           GazettePage, Section, Pager, Overlay
    icons.jsx            Icons for the four kinds of change
```

## Data notes

- `data.json` keeps every name, branch and title exactly as the Gazette printed it (Arabic).
  English labels live in `src/constants/labels.js`.
- People rows are compact arrays; `useRegisterData.js` documents the layout and converts them
  into objects (`name`, `governorate`, `branch`, `printings`, `status`, …).
- Data snapshot: 15 December 2026, from the dashboard's live database.
