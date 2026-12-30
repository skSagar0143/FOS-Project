# TS Kitchen Mobile

Native Android and iOS application for the single TS Kitchen deployment. This app connects to the existing FoodOrderSystem Spring Boot API. It intentionally has no tenant ID, tenant resolver, or multi-kitchen provisioning.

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
   - Physical phone: use your development computer's LAN IPv4 address, e.g. `http://192.168.x.x:8080/api`. Keep both devices on the same reachable network and allow the backend port through the computer firewall.
3. Set `GOOGLE_MAPS_API_KEY` in your local build environment and as an EAS environment secret for Android map tiles. Enable Maps SDK for Android, then restrict the key to the Android Maps SDK, package `in.tskitchen.app`, and the development/release signing SHA-1 fingerprints. Configure the same key as an EAS build environment variable.
4. Run `npm install`.
5. Run `npx expo install --check` and `npx expo-doctor` to validate native package compatibility with SDK 58.
6. Run `npx expo start` for the JS bundler.
7. Before enabling push notifications or creating EAS builds, run `npx eas-cli@latest init` and link this app to your Expo account. Add the generated project ID to `EXPO_PUBLIC_EAS_PROJECT_ID` or the EAS project configuration.

## Native development builds

This app includes native Razorpay, maps, push notification and background-location modules. Expo Go is not sufficient for the complete app.

- Android development APK: `eas build --profile development --platform android`
- iOS development build: `eas build --profile development --platform ios`
- Start the dev-client bundler: `npx expo start --dev-client`
- Android internal preview APK: `eas build --profile preview --platform android`
- Production Android AAB: `eas build --profile production --platform android`
- Production iOS build: `eas build --profile production --platform ios`

The first EAS build requires linking the Expo project and configuring the Android/iOS signing credentials.

## Backend integration

- API base URL is configured by `EXPO_PUBLIC_API_BASE_URL`; endpoint paths in the app omit the `/api` prefix.
- The app uses the existing authentication, order, kitchen, delivery, messaging, support, payment and admin APIs.
- Access and refresh tokens are stored with Expo SecureStore. Sign-out revokes the refresh token when the backend is reachable and always clears local credentials.
- Online checkout uses the native Razorpay SDK and verifies the payment signature with the backend. Configure Razorpay credentials in the backend before testing online payments.
- Customer address GPS and map views use device coordinates. Orders retain delivery coordinates for tracking.
- During a picked-up delivery, the delivery partner is asked whether to share location in the background. If allowed, the Android foreground service/iOS background location task posts location to the authenticated delivery API. Sharing is stopped when the delivery is completed or the user signs out. Foreground-only sharing remains available if background permission is declined.
- Background location requires a development or release build, not Expo Go. It is subject to OS battery controls and may be throttled by the device; terminating the app can stop background updates, depending on the platform.

## Push notification setup

The app obtains an Expo push token for Android and iOS and registers it with the existing `/devices/tokens` endpoint. The backend routes Expo tokens through the Expo Push API and can still handle native FCM tokens. Link the app with EAS (`eas init`), set `EXPO_PUBLIC_EAS_PROJECT_ID` when needed, and configure Android FCM V1 credentials plus an iOS APNs key in EAS credentials. Expo handles the handoff to FCM/APNs. The in-app notification list does not depend on push credentials.

## Current implementation

- Authentication: sign in, customer registration, forgot/reset password, secure token refresh and role-based access.
- Public browsing: guests can search and browse the TS Kitchen menu before signing in.
- Customer: menu search, cart, address book with GPS, checkout (COD and Razorpay), coupon validation, order history, tracking map, reorder, cancellation, payments, reviews, messaging, notifications and support tickets.
- Kitchen owner: dashboard, kitchen profile and delivery settings, manual open/close, operating hours and planned closures, FSSAI/logo uploads, categories and food items with images, inventory adjustments, staff and delivery-person accounts, delivery assignment, coupons and reports.
- Delivery partner: availability, assignments, accept/decline, pickup, navigation, COD collection, completion and foreground/background GPS sharing.
- Admin: dashboard, user/customer/kitchen/delivery-person management, orders, payments and refund initiation/history, reports, support tickets, audit logs, security events and platform settings.

The current website remains a separate Next.js client and will be audited and made responsive across phone, tablet and desktop after the native workflows are completed.
