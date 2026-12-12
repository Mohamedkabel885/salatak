# صلاتك — the Android build

The site and the app are one web build. This project adds the native shell around it.

## What to run

```
npm install
npm run build        # vite build -> dist/
npx cap sync android # copies dist/ into android/app/src/main/assets/public
cd android && ./gradlew assembleDebug
```

CI does the same on every push to main and leaves the APKs as the `salatak-apk` artifact.

## What the native side adds

- `SalatakPlugin` — the bridge the web app calls with its five prayer times and the reminder
  times. Each one becomes an exact alarm (`AlarmManager.setAlarmClock`), so it survives the app
  being closed.
- `AlarmReceiver` — wakes the adhan service.
- `AdhanService` — a mediaPlayback foreground service that plays the adhan recording and shows
  the notification with «صليت» and «إيقاف».
- `ActionReceiver` — handles those two buttons; «صليت» also tells the web side when it next opens.

The web side is `app/lib/nativeAlarms.ts`: it does nothing in a browser and only calls the plugin
when it exists.

## Signing

The debug APK is signed with the debug key and installs fine. For a release build that updates in
place, add four repository secrets: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`,
`KEY_PASSWORD`; the workflow signs `app-release-unsigned.apk` with them when they are present.

## What this cannot prove

Anything that needs a phone: the alarm firing with the app closed, the notification arriving, the
manufacturer battery saver leaving the app alone, and the adhan actually sounding.
