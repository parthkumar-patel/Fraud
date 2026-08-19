# Fraud

Turning Rec North Rivals / FRAUD into a friends-created challenges platform (starting hyper-focused on gym, then expandable to LeetCode-style or anything) is genius. The core shame + proof + group pressure loop you already have is the exact behavioral hook that makes apps addictive (Duolingo streaks x Strava KOM drama x BeReal authenticity).

## Dev Notes

### Package Manager

This repo uses `npm`.

- Keep `package-lock.json`
- Do not keep `yarn.lock`
- If Expo/EAS or `expo install` ever recreates `yarn.lock`, remove it again before CI or EAS builds

If `npm install` hits the current RNMapbox peer-deps conflict, use:

```bash
npm install --legacy-peer-deps
```

### EAS Build Profiles

Use these profiles for the current dev and preview setups:

```bash
eas build --platform ios --profile development
eas build --platform ios --profile development-simulator
eas build --platform android --profile development-android
eas build --platform ios --profile preview-simulator
eas build --platform android --profile preview-android
```

Notes:

- `development` is the shared base dev-client profile
- `development` is the standard profile for a physical iPhone dev client
- `development-simulator` is for iOS Simulator builds
- `development-android` produces an Android `apk`
- `preview` is the shared internal preview profile
- `preview-simulator` is for iOS Simulator preview builds
- `preview-android` produces an Android `apk`

### iOS Dev Client Reminder

`npm run ios:device` is the canonical command for a physical iPhone dev-client session. It starts Expo in `--dev-client --lan` mode and expects a development build with bundle identifier `com.fraudapp.fraud` to already be installed on the device.

Installing `expo-dev-client` in `package.json` is not enough by itself. You still need to build and install the dev client app.

Typical device loop:

```bash
eas build --platform ios --profile development
npm run ios:device
```

If LAN is blocked by VPN, firewall, or network policy, use the fallback:

```bash
npm run ios:tunnel
```

### Expo Go Fallback

If you only need a quick preview on your iPhone and do not need the Mapbox geofence editor, you can use Expo Go:

```bash
npm run ios:go
```

Notes:

- this starts Expo in Expo Go mode over tunnel for easier device access
- the app should boot in Expo Go for general flows like auth, dashboard, timer, and proof camera
- the challenge creation geofence map screen still requires the native dev client because it loads `@rnmapbox/maps`
