# Cookie Booth Jobs

A lightweight, offline-ready Progressive Web App (PWA) for fairly assigning and rotating Girl Scout cookie booth roles. Built with Vite, React, TypeScript, and Tailwind CSS v4.

## Features

- **100% Client-Side & Offline-Ready:** No backend, no API keys, and works in Airplane Mode once added to an iPhone Home Screen.
- **Persistent State:** Scout roster, current assignments, and round history save automatically to `localStorage`.
- **Fair Rotation:** Uses a Fisher-Yates shuffle that avoids assigning any scout the same job two rounds in a row.
- **iPhone-Friendly UI:** Safe-area insets, `44px+` touch targets, and `16px` inputs to prevent Safari auto-zoom.

## Local Development

```bash
npm install
npm run dev
```

To type-check and verify the production build:

```bash
npm run lint
npm run build
```

## Deploy to GitHub Pages

1. Create a new **Public** repository on GitHub named `cookie-booth-jobs`.
   *(If you use a different repo name, update `REPO_BASE` in `vite.config.ts` to match.)*
2. Push this project to the `main` branch.
3. In your repository, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
4. Wait ~60 seconds for the workflow in the **Actions** tab to finish, then open `https://<your-username>.github.io/cookie-booth-jobs/` in Safari on iPhone and tap **Share → Add to Home Screen**.
