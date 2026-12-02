# Upgrading to capacitor-live-activity 9

Version 9 requires Capacitor 9, Node.js 24+, and Xcode 27+. The minimum iOS deployment target is 16.0. Live Activities require iOS 16.2+, push-to-start requires iOS 17.2+, and scheduling requires iOS 26+.

## Migrate your app

If your app already uses Capacitor 9 and its iOS migration is complete, start at step 3. Your existing JavaScript calls and widget can continue to use the plugin.

1. Follow the [Capacitor 9 app migration guide](https://capacitorjs.com/docs/updating/9-0) to upgrade the Capacitor packages and adopt the SwiftUI app entry point.
2. Set **iOS Deployment Target** to 16.0 or later in the app and widget extension targets. In CocoaPods projects, also set `platform :ios, '16.0'` or later in `ios/App/Podfile`.
3. Install and sync the plugin.

   ```sh
   npm install capacitor-live-activity@^9
   npx cap sync ios
   ```

Swift Package Manager now builds Capacitor from source. Run `npx cap sync ios` after installing the npm dependencies and before opening or building the Xcode project. CocoaPods integration uses the published `CapacitorLiveActivity.podspec`.

For Capacitor 8 apps, use `capacitor-live-activity@8`.
