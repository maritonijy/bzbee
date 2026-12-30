# BZBEE Android app

This is the Android Studio project for BZBEE. It packages the existing mobile-first
HTML/CSS/JavaScript app inside an Android WebView, so the task lists, calendar,
Hive progress, local storage, import/export, and existing Supabase configuration
continue to use the same code and data model.

## Open and run

1. Open the `android` folder in Android Studio.
2. Let Android Studio sync the Gradle project.
3. Run the `app` configuration on an emulator or a connected Android device.

The app is intentionally offline-friendly. On Android it starts in local mode so
the existing UI works from the bundled assets; Supabase can be enabled later with
a native OAuth redirect if cross-device Google sync is required.

## Included web source

The runtime source is copied under `app/src/main/assets/bzbee/`. To update the
Android bundle after changing the web app, copy the current `app.html`,
`hive-config.js`, `supabase-config.js`, and `bzbee_icon.png` into that folder.
