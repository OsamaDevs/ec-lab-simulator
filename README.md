# CE2511 Electrical Circuits Lab — Simulator

A study simulator for the CE2511 lab practical, experiments 1–12. You wire each experiment on the lab's
"PC ELECTRONIC BOARD", set the PeakTech 3695 multimeters, press **تصحيح / Check**, and read the
recorded values once the wiring is correct. Arabic by default, with an English toggle.

- **Readings** come from the solved lab sheets. Where a value was not recorded, the meter shows the theoretical
  value and labels it *estimated*.
- **Show solution** loads an editable copy of a correct layout. Pressing it again resets the copy, and
  **Back to my wiring** restores your own work exactly.
- **Phones:** pinch or use two fingers to zoom and move, or move with one finger on empty space. Use ＋ / − and the
  Sockets / Whole board / Meters / All views to jump around. Tap a socket and then another to add a wire. Tap a
  component in the tray and then a socket to place it. The meter modes have a picker in the bottom bar.

## Run it locally

Requires [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run dev        # open the printed address, e.g. http://localhost:5173
```

To build and preview the production version:

```bash
npm run build      # writes the static site to dist/
npm run preview
```

## Deploy to Cloudflare Pages

The site is fully static (hash routing such as `#/exp/3`), so no redirects or server settings are needed.
It is live at **https://ec-lab-simulator.pages.dev**. A custom domain is optional.

**Publish an update** (run from this folder, signed in to the Cloudflare account that owns the project):

```bash
npx wrangler login     # once per machine: opens the browser to sign in to Cloudflare
npm run deploy         # builds, then uploads dist/ as the new production version
```

Each deploy also gets its own fixed address, such as `https://<id>.ec-lab-simulator.pages.dev`. Share the main
address above, which always shows the latest version.

**First-time setup on a new Cloudflare account.** `npm run deploy` fails with *project does not exist* until the
project is created. Create it once:

```bash
npx wrangler pages project create ec-lab-simulator --production-branch main --force
```

`--force` keeps it a classic Pages project with a `pages.dev` address. Without it, Wrangler tries to set the site up
on Cloudflare Workers instead, which needs Vite 6 or newer and fails with this project's Vite 5. Use `--force`
only for this one command, not for deploys. If someone else already has the name, choose another and change
`--project-name` in the `deploy` script in `package.json` to match.

**From Git:** push the project to GitHub or GitLab. Then in the Cloudflare dashboard choose
**Workers & Pages → Create → Pages → Connect to Git**, pick the repository and set: framework preset **Vite**
(or none), build command `npm run build`, output directory `dist`.

## Project layout

```
src/
  App.jsx                 home page, experiment page, language toggle
  i18n.js                 Arabic / English interface text
  experiments/expNN.jsx   one file per experiment: parts, correct circuits, steps, recorded readings, diagram
  experiments/index.js    the list of experiments
  lab/                    shared bench: board, parts, multimeters, wiring, checker, solution builder
```

Each experiment lists its sources (manual section, figure and table, solved-lab page) in the comment at the top
of its file.
