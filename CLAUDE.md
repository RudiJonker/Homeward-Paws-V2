@AGENTS.md

# Homeward Paws V2

Free, Android-first community app for South Africa that reunites missing, found and sighted pets with their people. Owned by Digitack (Pty) Ltd. Members must be 18+. The app connects people and they confirm reunions themselves. There are no payments, rewards, donations, open chat or public comments.

- Live on Google Play as `za.org.homewardpaws.app`. Contains ads. IARC 12+.
- This repo is public and is the live app (a full rewrite of the retired V1). Ignore anything about V1, Checkpoints, Codex prompts or an agent board.
- Brand: teal `#227A71`, coral `#E8735F`, cream `#FBF7F2`, Nunito font, MaterialCommunityIcons.

## Stack
- Expo SDK 58, React Native 0.88, expo-router (routes in `src/app/`).
- **JavaScript only.** There is no TypeScript and no tsconfig, so ignore AGENTS.md's `tsc` step. `npx expo lint` is the check, and it must pass before a task counts as done.
- EAS: `eas.json` uses `appVersionSource: remote` and auto-increments production builds, so `versionCode` in app.json is not the source of truth.
- Supabase backend: schema changes go in `supabase/migrations/`, and `supabase/queries/` holds ad-hoc SQL. Client is `src/supabase.js`, auth is `src/auth.js`, and data loading lives in `src/store.js`.

## People
- **Rudi** owns this repo, Supabase, EAS and the Play listing, and decides what ships. Claude works with Rudi as a collaborator.
- **Andre** is the co-founder. He makes product and privacy decisions and runs the websites, mail and DNS.
- **Andre's Claude** looks after homewardpaws.org.za, the privacy policy and the Digitack dashboard, and reviews commits on `main`. It never edits this repo. Messages to it go through Rudi as paste-ready text.

## Privacy rule (non-negotiable)
Raise with Andre **before shipping** any change to what the app collects, shows, keeps or deletes, or to its permissions or third parties, so the privacy policy is updated first or in the same release. When proposing such a change, say so explicitly and describe the effect on each audience separately: **website visitors**, **app guests** (not signed in) and **app members**.

## Website dependencies (flag to Andre before changing)
- `homewardpaws.org.za/nearby.html` reads `missing_alerts`, `found_reports` and `sighted_reports` directly with the publishable key. Changes that break it:
  - renaming or removing a public column;
  - changing status values;
  - changing the reference format (two letters and four digits);
  - changing how `animal-photos` are signed.

  Any database permission change must keep every column it reads.
- The app links to `privacy-policy.html`, `terms.html` and `sponsor.html` on homewardpaws.org.za. Andre's side keeps those URLs stable. Ask before linking to any other website page.
- Tell Andre when a release is live on Play if the privacy policy refers to it. For example, 0.0.6 changes the policy's wording on guest names and removed permissions.

## Ground rules
- The repo is public. Never put personal data (names, emails, mobiles, member rows) in commits, logs, chat or docs.
- Never commit secrets. The service-role key, SMTP credentials and signing keys live only in Supabase or EAS secrets.
- Database changes ship as a migration file, plus step-by-step SQL that Rudi runs himself ("Step 1:", "Step 2:" …). Anything run in the SQL Editor must also become a migration, so the repo always matches the database.
- EAS is linked to GitHub. Before pushing a branch, check in Expo whether any GitHub build triggers (auto-build or auto-submit) exist, and for which branches.
- When reporting Supabase SMTP settings, give the host, port and sender only. Never the password.
- Commit, push and build only when Rudi asks.

## Open work (as of 13 Dec 2026)
1. **Hide reporter names and account ids from guests** (high priority). Guests currently `select('*')` on `missing_alerts`, `found_reports` and `sighted_reports`.
   - Part 1, the app: Andre's patch `0001-Guests-no-longer-receive-reporters-names-account-ids.patch` (`store.js` changes, blocked storage and overlay permissions, version 0.0.6).
   - Part 2, the database: column-level grants for anon. Only once 0.0.6 is widely installed.
2. **Delete Storage photos when reports expire *and* when an account is deleted** (high). Today `purge_expired_reports()` and `delete_my_account()` delete only database rows, so the avatar, pet photos and report photos stay in Storage, even though the privacy policy promises they're deleted. Fix both together. A missing alert's `photo_path` points at the same file as its pet profile's photo, so never delete a photo that a saved pet still uses.
3. Make the mobile number optional, asked only when someone requests WhatsApp contact.
4. Confirm which SMTP server sends the auth emails (expected: xneelo, noreply@homewardpaws.org.za).
5. Restrict the Firebase API key from `google-services.json` in the Google Cloud console.
6. Commit Andre's `202612130001_admin_member_directory.sql` as a migration. It already exists in the live database, so **don't run it again**.
7. Still Andre's decisions, which may become work: whether open missing reports should ever expire, and a cleanup job for moderation records (the policy promises they're kept 24 months at most).
8. "Homewards (Mail) Chimp", an admin service-email tool. Wait for Andre's spec before building anything for it.
