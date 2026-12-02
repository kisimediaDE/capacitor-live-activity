# Capacitor Live Activity – Example Server

Minimal Node/TS server to send **Live Activity** pushes via **Firebase Cloud Messaging** (FCM HTTP v1).

## Requirements

- Node.js 24+
- Firebase Admin SDK 14 (installed by `npm ci`)
- A Firebase project with **APNs key** configured
- On-device iOS 17.2+ for **remote start** (push-to-start)
- Your app must collect:
  - **FCM registration token** (per device)
  - **Live Activity push token** (per activity) or **push-to-start token** (global) from ActivityKit/your plugin
- APNs headers for Live Activities:
  - apns-push-type: liveactivity
  - apns-topic: <APP_BUNDLE_ID>.push-type.liveactivity
  - apns-priority: 10
  - For FCM: use `apns.liveActivityToken` with the per-activity token or push-to-start token.

## Update token registration

The example server exposes `POST /live-activity/register-token` for native token registration via:

```ts
await LiveActivity.setUpdateTokenEndpoint({
  url: 'https://your-demo-server.example/live-activity/register-token',
});
```

The plugin posts `{ id, activityId, token }` when ActivityKit provides a per-activity update token.

For device testing, use an HTTPS endpoint reachable from the iPhone. The native plugin accepts HTTP URLs for loopback hosts on the device.

## Setup

```bash
cp .env.example .env
# set GOOGLE_APPLICATION_CREDENTIALS to your service account JSON
npm ci
npm run dev
```
