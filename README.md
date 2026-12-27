# TRAINING NOTE

A mobile-first Japanese training log prototype that can be installed as a PWA.

## Run locally

Serve this directory over HTTP (service workers do not work from `file://`):

```sh
python3 -m http.server 4173
```

Open `http://localhost:4173`. On iPhone, open the deployed HTTPS site in Safari and choose **共有 → ホーム画面に追加**.

## Publish with GitHub Pages

1. Put the contents of this project directory in the root of a GitHub repository.
2. In the repository, open **Settings → Pages** and choose **Deploy from a branch**.
3. Select the branch containing these files and the `/(root)` folder, then save.
4. Open the HTTPS URL provided by GitHub Pages. The relative asset paths and PWA scope support both root and repository-subpath URLs.

No build step or package installation is required.

## Data and integrations

- Actual entries are kept in browser `localStorage` under `training-note.records.v1`.
- Demo entries are defined separately in `app.js`, marked as samples in the UI, and never included in exports.
- JSON and CSV downloads contain actual entries only. JSON import adds entries without overwriting existing ones.
- `sw.js` caches the app shell for offline use after the first visit.
- Supabase and Garmin/Strava connections are not configured. The current storage boundary is intentionally local so a future Supabase adapter can replace it without mixing sample data with user records.
