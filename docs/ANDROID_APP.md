# Prelims Arena as an Android app

The Android app is the same web app wrapped with [Capacitor](https://capacitorjs.com) (`android-app/`).
It installs from an APK file (no Play Store) and holds the whole app, question bank and notes inside it,
so it opens offline. The website on GitHub Pages keeps working as before.

## One-time setup

### 1. Add the signing key to GitHub (3 secrets)
Every Android app must be signed, and every update must use the **same** key.
A key was generated for you (`prelims-arena-release.jks` + `SIGNING-KEY-README.txt`). Keep both files safe
forever (for example in a private Drive folder). They are not in the repo.

GitHub → this repo → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | the whole content of `keystore.base64.txt` |
| `ANDROID_KEYSTORE_PASSWORD` | the password from `SIGNING-KEY-README.txt` |
| `ANDROID_KEY_ALIAS` | `prelimsarena` |

Without these the build still works, but the APK is signed with a throwaway key and every update needs an uninstall first.

### 2. Build the APK
GitHub → **Actions → Build Android APK → Run workflow**. It takes about 10 to 20 minutes.
When it is green, a release called **latest-apk** appears (repo home page → *Releases*).
After that it rebuilds by itself whenever the app, questions or notes change on `main`.

## Install on the phone
1. On the phone open the repo's **Releases → latest-apk** and tap `prelims-arena.apk`.
2. Allow installs from this source (Chrome or Files), then **Install**. Play Protect may warn that the app is unknown: *Install anyway*.
3. Open **Prelims Arena**. Go to **Scores → Google Sheet sync**, enter your Sheet URL and passphrase, and sync once: your earlier results and notes come back from the Sheet.
4. Turn on reminders (Today screen or Scores → Study reminders) and allow notifications. When asked, also allow **Alarms & reminders** so they arrive on time.

**Updates:** no reinstall needed. A new build installs over the old app and keeps everything. The app checks for a new build on launch
(at most every 6 hours) and shows **"A new version of the app is ready"**; tap **Update**, then open the downloaded file.

## What is different from the website
- **Reminders** are scheduled on the phone (5:30 am, 2 pm, 10 pm) and re-planned each time you save progress. They stay quiet once the day's 50 + 25 is done. They cover the next 7 days, so open the app at least once a week. The old web reminders are not used inside the app. If you also installed the website on this phone, turn its reminders off to avoid doubles.
- **Backups** (Scores → Backup) open the Android share sheet, so you can save the file to Drive or send it on.
- **Data** is stored inside the app (not shared with the website on the same phone). Use Google Sheet sync to move between them.

## Developing
```bash
cd android-app
npm install
npm run sync          # copies the web app into android-app/www and the Android project
# build on a machine with Android Studio / JDK 21:
cd android && ./gradlew assembleDebug
```
The app-only code is `src/m8_native.js` (it does nothing in a normal browser). After editing `src/m*.js`, run
`python3 tools/build_extra.py --assemble` as usual.
