# Vercel Blob account sync setup

The scoreboard keeps working offline with IndexedDB. When deployed to Vercel, account login syncs each account private records through a private Vercel Blob store.

## 1. Deploy the project to Vercel

Import the GitHub repository as a Vercel project. The root contains the static app and the /api/auth and /api/sync Functions. This project uses Node.js 22 or later for @vercel/blob 3.x.

## 2. Connect a private Blob store

The score-keeper project is connected to the private Blob store. If setting it up again, connect the store to the project and Production. Vercel supplies server-side Blob credentials; keep them out of client files.

## 3. Set the server secret

In the Vercel project, add RALLY_SYNC_KEY under Settings > Environment Variables. Use a long random value (at least 32 characters), select Production, save, and redeploy. This is a server-only signing secret. Never enter it in the app.

## 4. Create or sign into accounts

Open the deployed app Sync page. Create an account with an account ID (3–32 lowercase letters, numbers, underscores, or hyphens) and a password of 10–128 characters. On another device, sign in with the same ID and password. Each account ID maps to a different private Blob path.

The app stores a salted scrypt password hash in the private Blob. Sessions last 30 days and are stored on each device. Account passwords have no email recovery flow, so keep them safe.

## Notes

- Local records are kept in IndexedDB. On first sync after sign-in, unowned local records are added to the signed-in account.
- The browser talks only to the same-origin API. Vercel Blob credentials and the server secret stay on Vercel.
- The sync API requires a Vercel deployment; GitHub Pages cannot run these API routes.
- Very large sync bundles can exceed the Vercel Function request body limit.