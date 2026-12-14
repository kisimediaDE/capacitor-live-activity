# 📡 capacitor-live-activity

[![npm](https://img.shields.io/npm/v/capacitor-live-activity)](https://www.npmjs.com/package/capacitor-live-activity)
[![bundle size](https://img.shields.io/bundlephobia/minzip/capacitor-live-activity)](https://bundlephobia.com/result?p=capacitor-live-activity)
[![License: MIT](https://img.shields.io/npm/l/capacitor-live-activity)](./LICENSE)
[![Platforms](https://img.shields.io/badge/platforms-iOS-orange)](#-platform-behavior)
[![Capacitor](https://img.shields.io/badge/capacitor-9.x-blue)](https://capacitorjs.com/)

A Capacitor plugin for managing iOS Live Activities using ActivityKit and Swift.

> [!TIP]
> 🚀 Looking for a ready-to-run demo? → [Try the Example App](./example-app/)

## 🧭 Table of contents

- [📡 capacitor-live-activity](#-capacitor-live-activity)
  - [🧭 Table of contents](#-table-of-contents)
  - [📦 Install](#-install)
  - [Upgrade from Capacitor 8](#upgrade-from-capacitor-8)
  - [🧩 Widget Setup (Required)](#-widget-setup-required)
    - [1. Add a Widget Extension in Xcode](#1-add-a-widget-extension-in-xcode)
    - [2. Configure the Widget (Example)](#2-configure-the-widget-example)
    - [3. Add GenericAttributes.swift to your Widget Target](#3-add-genericattributesswift-to-your-widget-target)
    - [4. Enable Push Notifications (Optional)](#4-enable-push-notifications-optional)
    - [5. Ensure Inclusion in Build](#5-ensure-inclusion-in-build)
  - [🧠 Platform behavior](#-platform-behavior)
  - [💡 Usage Examples](#-usage-examples)
    - [Basic Live Activity](#basic-live-activity)
    - [Scheduled Live Activity (iOS 26+)](#scheduled-live-activity-ios-26)
    - [Native Update Token Registration](#native-update-token-registration)
  - [📱 Example App](#-example-app)
  - [🛠 API](#-api)
    - [startActivity(...)](#startactivity)
    - [startActivityWithPush(...)](#startactivitywithpush)
    - [startActivityScheduled(...)](#startactivityscheduled)
    - [updateActivity(...)](#updateactivity)
    - [endActivity(...)](#endactivity)
    - [isAvailable()](#isavailable)
    - [isRunning(...)](#isrunning)
    - [getCurrentActivity(...)](#getcurrentactivity)
    - [listActivities()](#listactivities)
    - [observePushToStartToken()](#observepushtostarttoken)
    - [setUpdateTokenEndpoint(...)](#setupdatetokenendpoint)
    - [getActivityPushTokens(...)](#getactivitypushtokens)
    - [addListener('liveActivityPushToken', ...)](#addlistenerliveactivitypushtoken-)
    - [addListener('liveActivityPushToStartToken', ...)](#addlistenerliveactivitypushtostarttoken-)
    - [addListener('liveActivityUpdate', ...)](#addlistenerliveactivityupdate-)
    - [Interfaces](#interfaces)
      - [StartActivityOptions](#startactivityoptions)
      - [ScheduledActivityOptions](#scheduledactivityoptions)
      - [AlertConfiguration](#alertconfiguration)
      - [UpdateActivityOptions](#updateactivityoptions)
      - [EndActivityOptions](#endactivityoptions)
      - [LiveActivityState](#liveactivitystate)
      - [ListActivitiesResult](#listactivitiesresult)
      - [UpdateTokenEndpointOptions](#updatetokenendpointoptions)
      - [GetActivityPushTokensResult](#getactivitypushtokensresult)
      - [PluginListenerHandle](#pluginlistenerhandle)
      - [PushTokenEvent](#pushtokenevent)
      - [PushToStartTokenEvent](#pushtostarttokenevent)
      - [ActivityUpdateEvent](#activityupdateevent)
    - [Type Aliases](#type-aliases)
      - [Record](#record)

## 📦 Install

Version 9 requires Capacitor 9, Node.js 24+, and Xcode 27+. Set the iOS deployment target to at least 16.0. Live Activities use ActivityKit on iOS 16.2 and later.

```bash
npm install capacitor-live-activity@^9
npx cap sync ios
```

> [!IMPORTANT]
> This plugin **requires a Live Activity widget extension** to be present and configured in your Xcode project.  
> Without a widget, Live Activities will not appear on the lock screen or Dynamic Island.

## Upgrade from Capacitor 8

Follow the [Capacitor 9 app migration guide](https://capacitorjs.com/docs/updating/9-0), including the SwiftUI entry point. Set the iOS deployment target to 16.0 or later for both the app and widget targets. If you use CocoaPods, update the deployment target in `ios/App/Podfile` as well. See the [plugin upgrade notes](./BREAKING-9.0.0.md) for Swift Package Manager and CocoaPods details.

For projects on Capacitor 8, install `capacitor-live-activity@8`.

## 🧩 Widget Setup (Required)

To use Live Activities, your app must include a widget extension that defines the UI for the Live Activity using ActivityKit. Without this, the Live Activity will not appear on the Lock Screen or Dynamic Island.

### 1. Add a Widget Extension in Xcode

1.  Open your app’s iOS project in Xcode.
2.  Go to File > New > Target…
3.  Choose Widget Extension.
4.  Name it e.g. LiveActivityWidget.
5.  Check the box “Include Live Activity”.
6.  Finish and wait for Xcode to generate the files.

### 2. Configure the Widget (Example)

Make sure the widget uses the same attribute type as the plugin (e.g. GenericAttributes.swift):

```swift
import ActivityKit
import WidgetKit
import SwiftUI

struct LiveActivityWidgetLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: GenericAttributes.self) { context in
            // Lock Screen UI
            VStack {
                Text(context.state.values["title"] ?? "⏱")
                Text(context.state.values["status"] ?? "-")
            }
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(context.state.values["title"] ?? "")
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(context.state.values["status"] ?? "")
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(context.state.values["message"] ?? "")
                }
            } compactLeading: {
                Text("🔔")
            } compactTrailing: {
                Text(context.state.values["status"] ?? "")
            } minimal: {
                Text("🎯")
            }
        }
    }
}
```

### 3. Add GenericAttributes.swift to your Widget Target

The plugin and widget need the same `GenericAttributes` definition. Add `node_modules/capacitor-live-activity/ios/Sources/LiveActivityPlugin/Shared/GenericAttributes.swift` to your Xcode project, select **Copy files to destination**, and include it in the widget extension target. This path works with both Swift Package Manager and CocoaPods.

### 4. Enable Push Notifications (Optional)

To start or update Live Activities remotely, enable **Push Notifications** under **Signing & Capabilities** on the app target and configure APNs or your push provider. Local activities require only the widget and the `Info.plist` entry below.

### 5. Ensure Inclusion in Build

- In your **App target’s Info.plist**, ensure:

```xml
<key>NSSupportsLiveActivities</key>
<true/>
```

- Clean and rebuild the project (Cmd + Shift + K, then Cmd + B).

## 🧠 Platform behavior

- iOS 16.2+: Live Activities (local start/update/end)
- iOS 16.2+: Per-activity push updates for activities started with push enabled
- iOS 17.2+: Remote start via push-to-start
- iOS 26.0+: Schedule Live Activities to start at a future date
- Use a physical device for end-to-end testing, especially APNs delivery and Dynamic Island behavior.
- The web implementation reports Live Activities as unavailable. Native support is iOS-only.

## 💡 Usage Examples

### Basic Live Activity

```typescript
import { LiveActivity } from 'capacitor-live-activity';

// Start a basic Live Activity
await LiveActivity.startActivity({
  id: 'my-activity',
  attributes: {
    title: 'Delivery',
  },
  contentState: {
    status: 'On the way',
    eta: '15 min',
  },
});

// Update it
await LiveActivity.updateActivity({
  id: 'my-activity',
  contentState: {
    status: 'Almost there!',
    eta: '2 min',
  },
});

// End it
await LiveActivity.endActivity({
  id: 'my-activity',
  contentState: {
    status: 'Delivered',
    eta: '0 min',
  },
});
```

### Stale dates

`staleDate` is a UNIX timestamp in seconds, like `startDate` and `dismissalDate`. Once it passes, ActivityKit moves the activity to the `stale` state and `getCurrentActivity()` reports `isStale: true`, so your widget can show that its content is out of date.

Each update replaces the stale date. If you omit `staleDate` in `updateActivity()`, the update is sent without one and a stale date from an earlier start or update no longer applies. Pass it on every update to keep one.

```typescript
const inOneHour = Math.floor(Date.now() / 1000) + 60 * 60;

await LiveActivity.startActivity({
  id: 'my-activity',
  attributes: { title: 'Delivery' },
  contentState: { status: 'On the way' },
  staleDate: inOneHour,
});

await LiveActivity.updateActivity({
  id: 'my-activity',
  contentState: { status: 'Almost there!' },
  staleDate: Math.floor(Date.now() / 1000) + 60 * 60,
});
```

### Scheduled Live Activity (iOS 26+)

Schedule a Live Activity to start at a future date, perfect for upcoming events like sports games, meetings, or deliveries:

```typescript
import { LiveActivity } from 'capacitor-live-activity';

// Schedule a Live Activity to start in 2 hours
const futureDate = Date.now() / 1000 + 2 * 60 * 60; // UNIX timestamp in seconds

await LiveActivity.startActivityScheduled({
  id: 'game-activity',
  attributes: {
    homeTeam: 'Warriors',
    awayTeam: 'Lakers',
  },
  contentState: {
    status: 'Scheduled',
    startTime: '7:30 PM',
  },
  startDate: futureDate,
  alertConfiguration: {
    title: 'Game Starting Soon!',
    body: 'Warriors vs Lakers begins in 15 minutes',
    sound: 'default',
  },
  enablePushToUpdate: true, // Optional: enable push updates
  style: 'standard', // Optional: 'standard' or 'transient'
});

// The activity will automatically start at the scheduled time
// Listen for push tokens if enablePushToUpdate is true
LiveActivity.addListener('liveActivityPushToken', (event) => {
  console.log('Push token:', event.token);
  // Send this token to your server for push updates
});
```

### Native Update Token Registration

Configure a backend endpoint once before starting push-enabled Live Activities. iOS persists the endpoint URL and will POST each per-activity update token natively while still emitting the existing `liveActivityPushToken` event. Headers are used for the current app session only and are not persisted; avoid long-lived secrets in this option.

```typescript
await LiveActivity.setUpdateTokenEndpoint({
  url: 'https://api.example.com/live-activity/register-token',
  headers: {
    'X-Client': 'ios-app',
  },
});

await LiveActivity.startActivityWithPush({
  id: 'delivery-123',
  attributes: { type: 'delivery' },
  contentState: { status: 'Preparing' },
});
```

The endpoint receives:

```json
{
  "id": "delivery-123",
  "activityId": "system-activity-id",
  "token": "hex-encoded-live-activity-token"
}
```

If the app was not foregrounded when iOS emitted the token, retrieve the cached native token later:

```typescript
const { items } = await LiveActivity.getActivityPushTokens({ id: 'delivery-123' });
const latestToken = items.at(-1)?.token;
```

## 📱 Example App

The [example app](./example-app/README.md) includes local, scheduled, and push-driven Live Activity demos. The [example server](./example-server/README.md) sends remote start, update, and end events through Firebase Cloud Messaging.

## 🛠 API

<docgen-index>

* [`startActivity(...)`](#startactivity)
* [`startActivityWithPush(...)`](#startactivitywithpush)
* [`startActivityScheduled(...)`](#startactivityscheduled)
* [`updateActivity(...)`](#updateactivity)
* [`endActivity(...)`](#endactivity)
* [`isAvailable()`](#isavailable)
* [`isRunning(...)`](#isrunning)
* [`getCurrentActivity(...)`](#getcurrentactivity)
* [`listActivities()`](#listactivities)
* [`observePushToStartToken()`](#observepushtostarttoken)
* [`setUpdateTokenEndpoint(...)`](#setupdatetokenendpoint)
* [`getActivityPushTokens(...)`](#getactivitypushtokens)
* [`addListener('liveActivityPushToken', ...)`](#addlistenerliveactivitypushtoken-)
* [`addListener('liveActivityPushToStartToken', ...)`](#addlistenerliveactivitypushtostarttoken-)
* [`addListener('liveActivityUpdate', ...)`](#addlistenerliveactivityupdate-)
* [Interfaces](#interfaces)
* [Type Aliases](#type-aliases)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### startActivity(...)

```typescript
startActivity(options: StartActivityOptions) => Promise<void>
```

Start a new Live Activity with local (on-device) ActivityKit.

| Param         | Type                                                                  |
| ------------- | --------------------------------------------------------------------- |
| **`options`** | <code><a href="#startactivityoptions">StartActivityOptions</a></code> |

**Since:** 0.0.1

--------------------


### startActivityWithPush(...)

```typescript
startActivityWithPush(options: StartActivityOptions) => Promise<{ activityId: string; }>
```

Start a new Live Activity locally **with push support** (`pushType: .token`).

The per-activity APNs/FCM live-activity token will be emitted via
the `"liveActivityPushToken"` event shortly after starting.

| Param         | Type                                                                  |
| ------------- | --------------------------------------------------------------------- |
| **`options`** | <code><a href="#startactivityoptions">StartActivityOptions</a></code> |

**Returns:** <code>Promise&lt;{ activityId: string; }&gt;</code>

**Since:** 7.1.0

--------------------


### startActivityScheduled(...)

```typescript
startActivityScheduled(options: ScheduledActivityOptions) => Promise<{ activityId: string; }>
```

Schedule a new Live Activity to start at a future date (iOS 26+).

The activity will start at the specified date even if the app is in the background.
An alert configuration is required to notify the user when the activity starts.

Note: Scheduled activities count towards the system limit for simultaneous Live Activities.
The activity state will be `pending` until the scheduled start time.

| Param         | Type                                                                          |
| ------------- | ----------------------------------------------------------------------------- |
| **`options`** | <code><a href="#scheduledactivityoptions">ScheduledActivityOptions</a></code> |

**Returns:** <code>Promise&lt;{ activityId: string; }&gt;</code>

**Since:** 8.1.0

--------------------


### updateActivity(...)

```typescript
updateActivity(options: UpdateActivityOptions) => Promise<void>
```

Update an existing Live Activity (identified by your logical `id`).

| Param         | Type                                                                    |
| ------------- | ----------------------------------------------------------------------- |
| **`options`** | <code><a href="#updateactivityoptions">UpdateActivityOptions</a></code> |

**Since:** 0.0.1

--------------------


### endActivity(...)

```typescript
endActivity(options: EndActivityOptions) => Promise<void>
```

End an existing Live Activity (identified by your logical `id`).

Optionally provide a final state and a dismissal policy.

| Param         | Type                                                              |
| ------------- | ----------------------------------------------------------------- |
| **`options`** | <code><a href="#endactivityoptions">EndActivityOptions</a></code> |

**Since:** 0.0.1

--------------------


### isAvailable()

```typescript
isAvailable() => Promise<{ value: boolean; }>
```

Return whether Live Activities are enabled and allowed on this device.

**Note:** This method resolves to `{ value: boolean }` to match native.

**Returns:** <code>Promise&lt;{ value: boolean; }&gt;</code>

**Since:** 0.0.1

--------------------


### isRunning(...)

```typescript
isRunning(options: { id: string; }) => Promise<{ value: boolean; }>
```

Return whether a Live Activity with the given logical `id` is currently running.

**Note:** This method resolves to `{ value: boolean }` to match native.

| Param         | Type                         |
| ------------- | ---------------------------- |
| **`options`** | <code>{ id: string; }</code> |

**Returns:** <code>Promise&lt;{ value: boolean; }&gt;</code>

**Since:** 0.0.1

--------------------


### getCurrentActivity(...)

```typescript
getCurrentActivity(options?: { id?: string | undefined; } | undefined) => Promise<LiveActivityState | undefined>
```

Get the current Live Activity state.

If an `id` is provided, returns that specific activity.
If no `id` is given, returns the most recently started activity.

| Param         | Type                          |
| ------------- | ----------------------------- |
| **`options`** | <code>{ id?: string; }</code> |

**Returns:** <code>Promise&lt;<a href="#liveactivitystate">LiveActivityState</a>&gt;</code>

**Since:** 0.0.1

--------------------


### listActivities()

```typescript
listActivities() => Promise<ListActivitiesResult>
```

List known activities (ActivityKit `active`/`stale`/`pending` etc.)
for the shared `GenericAttributes` type.

Useful to discover activities that were started via push once the process
becomes aware of them.

**Returns:** <code>Promise&lt;<a href="#listactivitiesresult">ListActivitiesResult</a>&gt;</code>

**Since:** 7.1.0

--------------------


### observePushToStartToken()

```typescript
observePushToStartToken() => Promise<void>
```

iOS 17.2+: begin streaming the global **push-to-start** token.

The token will be emitted via `"liveActivityPushToStartToken"`.

**Since:** 7.1.0

--------------------


### setUpdateTokenEndpoint(...)

```typescript
setUpdateTokenEndpoint(options: UpdateTokenEndpointOptions) => Promise<void>
```

Configure a native endpoint that receives per-activity update tokens.

When a `liveActivityPushToken` is received, the iOS plugin will keep emitting
the existing event and additionally POST `{ id, activityId, token }` to this
endpoint. The endpoint URL is persisted on iOS so token registration can
continue across app launches. Headers are kept in memory for the current app
session only and should not contain long-lived secrets. Network errors are
logged natively and do not reject `startActivityWithPush`.

| Param         | Type                                                                              |
| ------------- | --------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#updatetokenendpointoptions">UpdateTokenEndpointOptions</a></code> |

**Since:** 8.2.0

--------------------


### getActivityPushTokens(...)

```typescript
getActivityPushTokens(options?: { id?: string | undefined; } | undefined) => Promise<GetActivityPushTokensResult>
```

Return cached per-activity update tokens that iOS has already received.

Use this as a fallback when `liveActivityPushToken` was emitted while the
WebView was not running, for example after a Live Activity was started via
push-to-start in the background. Pass `id` to filter by your logical
activity id.

| Param         | Type                          |
| ------------- | ----------------------------- |
| **`options`** | <code>{ id?: string; }</code> |

**Returns:** <code>Promise&lt;<a href="#getactivitypushtokensresult">GetActivityPushTokensResult</a>&gt;</code>

**Since:** 8.2.0

--------------------


### addListener('liveActivityPushToken', ...)

```typescript
addListener(eventName: 'liveActivityPushToken', listenerFunc: (event: PushTokenEvent) => void) => Promise<PluginListenerHandle>
```

Emitted when a per-activity live-activity push token becomes available
after calling `startActivityWithPush`.

| Param              | Type                                                                          |
| ------------------ | ----------------------------------------------------------------------------- |
| **`eventName`**    | <code>'liveActivityPushToken'</code>                                          |
| **`listenerFunc`** | <code>(event: <a href="#pushtokenevent">PushTokenEvent</a>) =&gt; void</code> |

**Returns:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Since:** 7.1.0

--------------------


### addListener('liveActivityPushToStartToken', ...)

```typescript
addListener(eventName: 'liveActivityPushToStartToken', listenerFunc: (event: PushToStartTokenEvent) => void) => Promise<PluginListenerHandle>
```

Emitted when a global **push-to-start** token is available (iOS 17.2+).

| Param              | Type                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code>'liveActivityPushToStartToken'</code>                                                 |
| **`listenerFunc`** | <code>(event: <a href="#pushtostarttokenevent">PushToStartTokenEvent</a>) =&gt; void</code> |

**Returns:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Since:** 7.1.0

--------------------


### addListener('liveActivityUpdate', ...)

```typescript
addListener(eventName: 'liveActivityUpdate', listenerFunc: (event: ActivityUpdateEvent) => void) => Promise<PluginListenerHandle>
```

Emitted when the lifecycle of a Live Activity changes (e.g. active → stale).

| Param              | Type                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------- |
| **`eventName`**    | <code>'liveActivityUpdate'</code>                                                       |
| **`listenerFunc`** | <code>(event: <a href="#activityupdateevent">ActivityUpdateEvent</a>) =&gt; void</code> |

**Returns:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Since:** 7.1.0

--------------------


### Interfaces


#### StartActivityOptions

Options for starting a Live Activity.

| Prop               | Type                                                            | Description                                                                                                                                                                                                                                      |
| ------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`id`**           | <code>string</code>                                             | Logical identifier you use to reference the activity.                                                                                                                                                                                            |
| **`attributes`**   | <code><a href="#record">Record</a>&lt;string, string&gt;</code> | Immutable attributes for the activity.                                                                                                                                                                                                           |
| **`contentState`** | <code><a href="#record">Record</a>&lt;string, string&gt;</code> | Initial dynamic content state.                                                                                                                                                                                                                   |
| **`timestamp`**    | <code>number</code>                                             | Optional UNIX timestamp when the activity started.                                                                                                                                                                                               |
| **`staleDate`**    | <code>number</code>                                             | Optional UNIX timestamp (in seconds) when the activity becomes stale. Once this date passes, ActivityKit moves the activity to the `stale` state and `getCurrentActivity()` reports `isStale: true`. If omitted, the activity has no stale date. |


#### ScheduledActivityOptions

Options for scheduling a Live Activity to start at a future date (iOS 26+).

| Prop                     | Type                                                              | Description                                                                                                                                                                                                                                      | Default                 |
| ------------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- |
| **`id`**                 | <code>string</code>                                               | Logical identifier you use to reference the activity.                                                                                                                                                                                            |                         |
| **`attributes`**         | <code><a href="#record">Record</a>&lt;string, string&gt;</code>   | Immutable attributes for the activity.                                                                                                                                                                                                           |                         |
| **`contentState`**       | <code><a href="#record">Record</a>&lt;string, string&gt;</code>   | Initial dynamic content state.                                                                                                                                                                                                                   |                         |
| **`startDate`**          | <code>number</code>                                               | UNIX timestamp (in seconds) when the Live Activity should start. Must be in the future. The system will start the activity at this time even if the app is in the background.                                                                    |                         |
| **`alertConfiguration`** | <code><a href="#alertconfiguration">AlertConfiguration</a></code> | Alert configuration to notify the user when the activity starts. Required for scheduled activities to inform users about the started Live Activity.                                                                                              |                         |
| **`enablePushToUpdate`** | <code>boolean</code>                                              | Whether to enable push notifications for this activity. If true, the activity will receive push token updates via the `liveActivityPushToken` event.                                                                                             | <code>false</code>      |
| **`style`**              | <code>'standard' \| 'transient'</code>                            | Activity style: 'standard' or 'transient'. - 'standard': Activity continues until explicitly ended or max duration reached. - 'transient': Activity appears in Dynamic Island but ends automatically when device locks.                          | <code>'standard'</code> |
| **`staleDate`**          | <code>number</code>                                               | Optional UNIX timestamp (in seconds) when the activity becomes stale. Once this date passes, ActivityKit moves the activity to the `stale` state and `getCurrentActivity()` reports `isStale: true`. If omitted, the activity has no stale date. |                         |


#### AlertConfiguration

Alert configuration shown for certain updates.

| Prop        | Type                | Description                            |
| ----------- | ------------------- | -------------------------------------- |
| **`title`** | <code>string</code> | Optional title of the alert.           |
| **`body`**  | <code>string</code> | Optional body text of the alert.       |
| **`sound`** | <code>string</code> | Optional sound file name or "default". |


#### UpdateActivityOptions

Options for updating a Live Activity.

| Prop               | Type                                                              | Description                                                                                                                                                                                                                                                                               |
| ------------------ | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`id`**           | <code>string</code>                                               | Logical identifier of the activity to update.                                                                                                                                                                                                                                             |
| **`contentState`** | <code><a href="#record">Record</a>&lt;string, string&gt;</code>   | Updated dynamic content state.                                                                                                                                                                                                                                                            |
| **`alert`**        | <code><a href="#alertconfiguration">AlertConfiguration</a></code> | Optional alert configuration to show a notification banner or Apple Watch alert.                                                                                                                                                                                                          |
| **`timestamp`**    | <code>number</code>                                               | Optional UNIX timestamp for the update.                                                                                                                                                                                                                                                   |
| **`staleDate`**    | <code>number</code>                                               | Optional UNIX timestamp (in seconds) when the activity becomes stale. Each update replaces the previous stale date. If omitted, the update is sent without a stale date, so a stale date from an earlier start or update no longer applies. Pass `staleDate` on every update to keep one. |


#### EndActivityOptions

Options for ending a Live Activity.

| Prop                  | Type                                                            | Description                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`id`**              | <code>string</code>                                             | Logical identifier of the activity to end.                                                                                                                                                                                                                                                                                                                                      |
| **`contentState`**    | <code><a href="#record">Record</a>&lt;string, string&gt;</code> | Final dynamic content state to render before dismissal.                                                                                                                                                                                                                                                                                                                         |
| **`timestamp`**       | <code>number</code>                                             | Optional UNIX timestamp for the end event.                                                                                                                                                                                                                                                                                                                                      |
| **`dismissalDate`**   | <code>number</code>                                             | Optional future dismissal time (UNIX). If provided without `dismissalPolicy`, the `after` dismissal policy applies.                                                                                                                                                                                                                                                             |
| **`dismissalPolicy`** | <code>'default' \| 'immediate' \| 'after'</code>                | Optional dismissal policy. - `default`: the system default dismissal behavior. - `immediate`: dismiss the Live Activity immediately after ending it. - `after`: dismiss the Live Activity after `dismissalDate`; requires `dismissalDate`. If omitted, `dismissalDate` still maps to `after` for backward compatibility; otherwise the system default dismissal policy applies. |


#### LiveActivityState

Represents the state of a Live Activity returned by the plugin.

| Prop            | Type                                                            | Description                                                                                   |
| --------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **`id`**        | <code>string</code>                                             | System activity identifier (`Activity.id`).                                                   |
| **`values`**    | <code><a href="#record">Record</a>&lt;string, string&gt;</code> | Current dynamic values.                                                                       |
| **`isStale`**   | <code>boolean</code>                                            | Whether ActivityKit reports the activity as stale, which happens once its `staleDate` passes. |
| **`isEnded`**   | <code>boolean</code>                                            | Whether the activity has ended.                                                               |
| **`startedAt`** | <code>string</code>                                             | ISO string of when the activity started (if provided).                                        |


#### ListActivitiesResult

Result of listing activities.

| Prop        | Type                                                              |
| ----------- | ----------------------------------------------------------------- |
| **`items`** | <code>{ id: string; activityId: string; state: string; }[]</code> |


#### UpdateTokenEndpointOptions

Options for native per-activity update token registration.

| Prop          | Type                                                            | Description                                                                                                                                                             |
| ------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`url`**     | <code>string</code>                                             | Absolute HTTPS URL that receives the update token registration payload. On iOS, HTTP is accepted only for loopback development hosts (`localhost`, `127.0.0.1`, `::1`). |
| **`headers`** | <code><a href="#record">Record</a>&lt;string, string&gt;</code> | Optional HTTP headers added to the registration POST for the current app session only. Headers are not persisted; avoid long-lived secrets here.                        |


#### GetActivityPushTokensResult

Result of listing cached per-activity update tokens.

| Prop        | Type                          |
| ----------- | ----------------------------- |
| **`items`** | <code>PushTokenEvent[]</code> |


#### PushTokenEvent

Event payload for per-activity live-activity push tokens.

| Prop             | Type                | Description                                                 |
| ---------------- | ------------------- | ----------------------------------------------------------- |
| **`id`**         | <code>string</code> | Your logical ID (the one you passed to start).              |
| **`activityId`** | <code>string</code> | System activity identifier (Activity.id).                   |
| **`token`**      | <code>string</code> | Hex-encoded APNs/FCM live activity token for this activity. |


#### PluginListenerHandle

| Prop         | Type                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |


#### PushToStartTokenEvent

Event payload for the global push-to-start token (iOS 17.2+).

| Prop        | Type                | Description                                           |
| ----------- | ------------------- | ----------------------------------------------------- |
| **`token`** | <code>string</code> | Hex-encoded APNs/FCM push-to-start token (iOS 17.2+). |


#### ActivityUpdateEvent

Event payload for activity lifecycle updates.

| Prop             | Type                | Description                               |
| ---------------- | ------------------- | ----------------------------------------- |
| **`id`**         | <code>string</code> | Your logical ID (attributes.id).          |
| **`activityId`** | <code>string</code> | System activity identifier (Activity.id). |
| **`state`**      | <code>string</code> | ActivityKit state as a string.            |


### Type Aliases


#### Record

Construct a type with a set of properties K of type T

<code>{ [P in K]: T; }</code>

</docgen-api>
