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

## Open work (as of 19 Dec 2026)
1. **Hide reporter names and account ids from guests** (high priority).
   - Part 1, the app: done. Version 0.0.6 (build 10), where guests select only public columns, has been live in production on Play since **15 Dec 2026** with a full rollout.
   - Part 2, the database: revoke anon's `select` on `missing_alerts`, `found_reports` and `sighted_reports`, and grant column-level `select` on the public columns. Wait until 0.0.6 is widely installed (about 2 weeks after release, so around 29 Dec 2026). Andre sends the steps. Keep every column `nearby.html` reads. Retest the guest view, because the block-visibility policies use `owner_id`.
2. **Storage photo cleanup** (medium). In-app account deletion already removes all of a member's photos (`removeStorageFolder` in `src/components/AppMenu.js`), and the policy is accurate. Remaining gaps:
   - Found and sighted report photos stay in Storage after `purge_expired_reports()` deletes the rows.
   - Accounts deleted outside the app (by an admin) leave their Storage folders behind.
   - The cleanup must never delete a photo a saved pet still uses. A missing alert's `photo_path` is the same file as its pet profile's photo.
3. Restrict the Firebase API key from `google-services.json` in the Google Cloud console. Include the SHA-1 of both the Play app-signing key and the EAS upload key, or push and Google sign-in break.
4. Still Andre's decision, which may become work: a cleanup job for moderation records (the policy promises they're kept 24 months at most).
5. 0.0.7 (branch `browse-local-all`, aimed at before New Year, no database changes; agreed 19 Dec 2026):
   - Browse has Local (the member's province), All (South Africa) and Filters buttons. It opens on All when Local is empty. Guests have no saved location, so tapping Local asks for their province, which is kept in memory only until the app closes.
   - A "Support Homeward Paws / Become a sponsor" banner replaces the "Ad space" placeholder. It must never keep an AdMob ad from showing.
   - `android.versionCode` is removed from app.json (EAS keeps the real build number remotely).
6. 0.0.8 (January 2027):
   - The 90-day missing-alert expiry (branch `missing-alert-expiry`): run Part A SQL, test on a device, release, then run Part B and tell Andre the same day. Must be live before 11 Feb 2027, when the first reminders are due.
   - Bring the 8 packages `npx expo-doctor` flags up to date with `npx expo install --check`, then retest on a device.
7. "Homewards (Mail) Chimp", an admin service-email tool. Wait for Andre's spec before building anything for it.

Done: auth email goes through xneelo (`smtp.digitack.co.za`, sender `noreply@digitack.co.za`); moving to a homewardpaws.org.za sender is optional and later. The `admin_member_directory()` migration is committed (`e18e74d`). From 0.0.6, a pet with an open missing alert can't be deleted (checked in the UI and in `store.removeAnimal`), so the alert's shared photo is safe. Andre decided the mobile number stays required at sign-up (Dec 2026), so it's not an open item.
