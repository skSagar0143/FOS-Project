# Restaurant-branded FOS Mobile

Native Android and iOS application for FOS restaurants. Every restaurant app is built from this same Expo/React Native source code. Restaurant identity is supplied at build time; do not fork or copy the source for each restaurant.

## Requirements

- Node.js 22.13 or newer
- npm
- Android Studio for Android emulator/device builds
- Xcode on macOS for local iOS simulator/device builds
- Expo/EAS account for cloud development and release builds

## Setup

1. Copy `.env.example` to `.env`.
2. Set `EXPO_PUBLIC_API_BASE_URL` to the backend URL ending in `/api`.
   - Android emulator: `http://10.0.2.2:8080/api`
   - iOS simulator: `http://localhost:8080/api`
   - Physical phone: use your development computer's LAN IPv4 address.
3. Set the restaurant identity variables for the tenant being built. TS Kitchen defaults are provided. For a new restaurant, set a unique tenant ID and slug, app name, app slug, Android package and iOS bundle identifier. The tenant ID must be issued by the platform backend; never invent a database name or connection string in the app.
4. Set `GOOGLE_MAPS_API_KEY` in the local build environment and as an EAS build secret. Restrict the key to the Android Maps SDK, the configured Android package and the release signing SHA-1 fingerprints.
5. Run `npm install`.
6. Run `npx expo install --check` and `npx expo-doctor` to validate native package compatibility.
7. Run `npx expo start` for the JS bundler.
8. Run `npx eas-cli@latest init` and link the project to your Expo account. Add the generated project ID to `EXPO_PUBLIC_EAS_PROJECT_ID`.

## Build one branded app per restaurant

The app configuration reads these build-time variables:

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_TENANT_ID` | Platform-issued immutable restaurant ID |
| `EXPO_PUBLIC_TENANT_SLUG` | Public restaurant slug |
| `EXPO_PUBLIC_APP_NAME` | Name displayed on the device |
| `EXPO_PUBLIC_APP_SLUG` | Unique Expo project slug |
| `EXPO_PUBLIC_APP_SCHEME` | Deep-link scheme |
| `EXPO_PUBLIC_ANDROID_PACKAGE` | Unique Android application ID |
| `EXPO_PUBLIC_IOS_BUNDLE_IDENTIFIER` | Unique iOS bundle ID |

Configure a separate EAS environment for each restaurant and run the same build commands against that environment:

- Android development APK: `eas build --profile development --platform android`
- Android internal preview APK: `eas build --profile preview --platform android`
- Production Android AAB: `eas build --profile production --platform android`
- Production iOS build: `eas build --profile production --platform ios`

Each restaurant needs its own app-store identifiers, icon/splash assets, signing credentials and store listing. The business logic and screens remain shared. Expo app display name and identifiers are build-time settings; changing them requires a new native build.

## Backend tenant isolation

The mobile API client sends the configured `X-Tenant-ID` header on API requests, refresh and logout. This header is a tenant-routing hint only. The backend must resolve it against its trusted tenant registry and bind the authenticated user/token to that tenant before tenant data is accessed. Do not expose tenant database credentials to the mobile app.

## Native development builds

This app includes native Razorpay, maps, push notification and background-location modules. Expo Go is not sufficient for the complete app. The first EAS build requires linking the Expo project and configuring Android/iOS signing credentials.

## Backend integration

- API base URL is configured by `EXPO_PUBLIC_API_BASE_URL`; endpoint paths in the app omit the `/api` prefix.
- Access and refresh tokens are stored with Expo SecureStore.
- The app uses the existing authentication, order, kitchen, delivery, messaging, support, payment and admin APIs.
- Configure Razorpay, maps, push notification and platform credentials on the backend/EAS side before testing those integrations.

## Current implementation

The existing customer, kitchen, delivery and admin workflows remain in the shared mobile source. Tenant-aware backend routing and provisioning are separate implementation stages; sending the tenant header alone does not provide data isolation.
