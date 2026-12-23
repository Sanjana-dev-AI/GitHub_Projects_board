# Sanjana's Project Portfolio

A lightweight, responsive portfolio for showcasing projects and learning
progress. The site is built with plain HTML, CSS, and JavaScript and can be
published as a static site with GitHub Pages.

## Features

- Browse, search, and filter the project collection.
- Add, edit, and remove projects with the owner tools.
- Load the shared project list from `projects.json`.
- Cache project changes locally with `localStorage` as an offline fallback.
- Deploy automatically to GitHub Pages from the `main` branch.

## Getting started

### Requirements

- [Node.js](https://nodejs.org/) for generating the local browser configuration.
- A static file server for local preview (Python's built-in server is used below).

### Run locally

1. Create a `.env` file in the project root with your own passphrase:

   ```dotenv
   OWNER_PASSPHRASE=replace-with-a-long-unique-phrase
   ```

2. Generate the browser configuration:

   ```powershell
   node .\build-config.js
   ```

3. Start a local static server:

   ```powershell
   python -m http.server 8000
   ```

4. Open [http://localhost:8000](http://localhost:8000).

The `.env` and generated `config.js` files are ignored by Git and should not be
committed.

## Deployment

The GitHub Actions workflow in `.github/workflows/deploy.yml` builds and
deploys the site when changes are pushed to `main`. It can also be started
manually from the repository's **Actions** tab.

Before the first deployment:

1. In GitHub, open **Settings → Secrets and variables → Actions**.
2. Create a **repository secret** named `OWNER_PASSPHRASE`. Set its value to a
   strong passphrase of your choice. Do not share it in source code or commit it.
3. Open **Settings → Pages** and select **GitHub Actions** as the build and
   deployment source.
4. Run the **Deploy portfolio** workflow again, or push a commit to `main`.

The workflow requires this secret to generate `config.js`. If the secret is
missing, the build stops with an error instead of deploying a site with owner
tools disabled.

## Owner tools and data

Enter the configured passphrase in the project search field to unlock the
owner tools for the current browser session. The public project list is loaded
from `projects.json`, so every visitor and device sees the same deployed list.

When a project is added, edited, or deleted, the site downloads an updated
`projects.json` file. Replace the repository's `projects.json` with that download
and push it to `main` to publish the change to the phone and all other devices.

**Security note:** this is a static, client-side portfolio. The passphrase is
included in the generated browser configuration and can be inspected by site
visitors. It is only a convenience gate for the editing interface, not secure
authentication. Do not use it to protect sensitive information or authorize
access to a backend.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Portfolio page and project editor dialog |
| `styles.css` | Responsive visual styles |
| `app.js` | Project rendering, filtering, and shared/project editor behavior |
| `projects.json` | Shared project list served to every device |
| `build-config.js` | Generates `config.js` from the local `.env` file |
| `.github/workflows/deploy.yml` | GitHub Pages build and deployment workflow |
| `supabase-setup.sql` | SQL schema and policies for a possible Supabase-backed setup |

The public project list is maintained through `projects.json`. Browser local
storage is only a fallback/cache and does not replace the repository-backed
list. Running `supabase-setup.sql` alone does not connect the site to Supabase.
