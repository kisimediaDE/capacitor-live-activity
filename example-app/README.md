# Live Activity Example App

The example uses Capacitor 9, Vite 8, Swift Package Manager, and a Live Activity widget extension.

## Run on iOS

Use Node.js 24+, Xcode 27+, and an iPhone running iOS 16.2 or later. From the repository root, build the local plugin, then build and sync the app.

```bash
npm ci
npm run build
cd example-app
npm ci
npm run build
npx cap sync ios
npx cap open ios
```

Select your development team for the app and widget targets in Xcode, then run the **App** scheme. If you rebuild the plugin, rerun `npm ci` in `example-app` to refresh the installed copy before building and syncing again.

## Demos

| Demo | What it covers |
| --- | --- |
| Custom | Display arbitrary key-value pairs |
| Delivery | Delivery status and ETA |
| Taxi | Driver and ride information |
| Food | Food order progress |
| Egg Timer | Countdown timer |
| Workout | Distance, duration, and pace |
| Scheduled | Schedule a Live Activity on iOS 26+ |
| Push | Remote start on iOS 17.2+, remote updates and dismissal, and token registration |

The `type` field in `attributes` selects the widget's SwiftUI layout. Each demo's web source is under `src/demos/`.

## Test the Push demo

1. Register the example app's bundle ID in Firebase and configure an APNs authentication key. Place `GoogleService-Info.plist` in `ios/App/App/` so Xcode bundles it with the app.
2. Set up the [example server](../example-server/README.md) with the same Firebase project and bundle ID.
3. Enter a server URL reachable from the iPhone. Use HTTPS for native update-token registration.
4. On the iPhone, obtain an FCM registration token and the appropriate ActivityKit token in the Push demo. Test push-to-start with the app in the background.
