# TS Kitchen Mobile

Native Android and iOS application for the single TS Kitchen deployment. This app connects to the existing FoodOrderSystem Spring Boot API. It intentionally has no tenant ID, tenant resolver, or multi-kitchen provisioning.

## Requirements

- Node.js 22.13 or newer
- npm
- Android Studio for Android emulator/device builds
- Xcode on macOS for local iOS simulator/device builds

## Setup

1. Copy `.env.example` to `.env`.
2. Set `EXPO_PUBLIC_API_BASE_URL` to the backend URL ending in `/api`.
   - Android emulator: `http://10.0.2.2:8080/api`
   - iOS simulator: `http://localhost:8080/api`
   - Physical phone: use the computer's LAN IP, e.g. `http://192.168.x.x:8080/api`, and ensure both devices can reach it.
3. Run `npm install`.
4. Run `npx expo install --fix` to align Expo native package versions with the installed SDK.
5. Run `npx expo start`.

## Security and device capabilities

- Access and refresh tokens are stored with Expo SecureStore.
- The app requests foreground location only when a location feature is used.
- Background location is not enabled in this initial setup. Delivery tracking will be designed as an explicit active-delivery feature and configured separately after its backend contract and platform permissions are verified.
- Push notification registration will use the existing `/devices/tokens` backend API.

## Current implementation stage

Foundation: app configuration, typed auth models, secure token storage, API client with refresh handling, role-aware session routing, and location permission/current-position helpers. Customer, kitchen owner, admin, and delivery workflows are being built on this foundation.

The existing Next.js website remains a separate responsive web client.