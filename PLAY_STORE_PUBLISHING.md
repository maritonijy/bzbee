# BZBEE Play Store publishing guide

This guide covers preparing the BZBEE Android app for Google Play, publishing a release, and choosing a way to earn revenue while keeping the app free to install.

## Current project settings

- Android application ID: `com.bzbee.app`
- Minimum Android version: API 26
- Target Android API: 37
- Version: `1.0` (`versionCode` 1)
- The Android app loads the BZBEE web interface from bundled assets in `app/src/main/assets/bzbee/`.

Google Play currently requires new apps and updates to target API 36 or higher. The project targets API 37, which meets that requirement. Check the [current Play target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878) before each release because the requirement changes over time.

## Prepare a release build

1. Open the project in Android Studio and let Gradle sync.
2. Confirm the app launches and the task, calendar, import/export, and notification flows work on a real device or emulator.
3. In Android Studio, choose **Build > Generate Signed Bundle / APK**.
4. Choose **Android App Bundle**.
5. Create or select an upload key, then build the **release** bundle.
6. Keep the keystore and passwords backed up securely. Do not commit them to GitHub.
7. Find the generated `.aab` file under the app module's `build/outputs/bundle/` directory.

For future updates, increment `versionCode` in `app/build.gradle.kts` and update `versionName` before building another bundle. Never lose the signing key used for the app; keep the Play App Signing and upload-key recovery details safe.

## Set up Google Play Console

1. Create a Google Play developer account and complete the identity and account verification steps requested by Play Console.
2. In Play Console, create an app named BZBEE and select its default language and app type.
3. Complete the store listing: app name, short and full descriptions, icon, screenshots, category, and contact details.
4. Add a public privacy policy URL. Complete the Data safety form based on the app's actual behavior, including any use of Supabase, analytics, crash reporting, or advertising SDKs.
5. Complete the content rating, target audience, ads, app access, and other policy declarations that apply.
6. Upload the signed `.aab` to internal testing first. Fix issues found by testers before moving to a closed test or production.
7. Submit the production release for review when Play Console makes production available.

If the developer account is a personal account created after November 13, 2023, Google currently requires a closed test with at least 12 testers opted in continuously for 14 days before the account can apply for production access. See [Google Play's testing requirements for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465).

## Monetization while keeping BZBEE free

Making the app free to install does not create income by itself. Revenue depends on adding a monetization feature and attracting users. Google Play supports ads, one-time in-app products, and subscriptions.

### Option 1: Ads

Add an ad provider SDK and place ads in areas that do not interrupt task entry, completing a task, or navigating the app. Update the privacy policy and Data safety form to describe the ad SDK's data use. Follow the [Google Play ads policy](https://support.google.com/googleplay/android-developer/answer/9857753); ads must not mislead users, imitate system UI, or disrupt normal app use.

### Option 2: Paid upgrade

Keep core task and calendar features free, then offer an optional one-time purchase for features such as additional themes, advanced insights, or an ad-free experience. For digital features sold inside a Play-distributed app, use Google Play Billing unless a specific policy exception applies. See [Google Play's payments policy](https://support.google.com/googleplay/android-developer/answer/10281818) and the [Play Billing integration guide](https://developer.android.com/google/play/billing/integrate).

### Option 3: Subscription

Offer a subscription only if BZBEE provides ongoing value, such as a cloud sync or premium planning service. Clearly state what the subscription includes, its price, renewal terms, and cancellation method. Use Google Play Billing for the digital subscription unless an applicable policy exception applies.

### BZBEE's current status

The current Android project does not include an ad SDK or Google Play Billing integration. It will not earn ad or purchase revenue as-is. Choose a model before adding its SDK and code, then update the store listing, privacy policy, and Data safety answers to match the shipped app. A reasonable starting point is a free core app with an optional one-time premium upgrade; actual earnings are not guaranteed.

## Before submitting

- Confirm the final app name, icon, screenshots, support contact, and privacy policy are ready.
- Check that the privacy policy and Data safety answers describe real app behavior, including optional account or Supabase sync and any monetization SDKs.
- Remove test-only configuration and verify that no signing keys, passwords, or private service credentials are included in the release or repository.
- Test the signed release build, not only a debug build.
- Confirm `versionCode` is higher than the previous Play release when uploading an update.

## Official references

- [Google Play target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878)
- [Testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Google Play payments policy](https://support.google.com/googleplay/android-developer/answer/10281818)
- [Google Play ads policy](https://support.google.com/googleplay/android-developer/answer/9857753)
- [Google Play Billing integration](https://developer.android.com/google/play/billing/integrate)
