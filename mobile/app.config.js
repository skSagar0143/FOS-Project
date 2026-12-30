const app = require("./app.json").expo;

const appName = process.env.EXPO_PUBLIC_APP_NAME || app.name || "TS Kitchen";
const appSlug = process.env.EXPO_PUBLIC_APP_SLUG || app.slug || "ts-kitchen";
const tenantSlug = process.env.EXPO_PUBLIC_TENANT_SLUG || "ts-kitchen";
const safeScheme = (process.env.EXPO_PUBLIC_APP_SCHEME || appSlug).toLowerCase().replace(/[^a-z0-9+.-]/g, "-");

module.exports = () => ({
  ...app,
  name: appName,
  slug: appSlug,
  scheme: safeScheme,
  ios: {
    ...app.ios,
    bundleIdentifier: process.env.EXPO_PUBLIC_IOS_BUNDLE_IDENTIFIER || app.ios?.bundleIdentifier,
  },
  android: {
    ...app.android,
    package: process.env.EXPO_PUBLIC_ANDROID_PACKAGE || app.android?.package,
  },
  extra: {
    ...app.extra,
    tenantId: process.env.EXPO_PUBLIC_TENANT_ID || "ts-kitchen",
    tenantSlug,
    eas: {
      ...app.extra?.eas,
      projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID || app.extra?.eas?.projectId,
    },
  },
  plugins: [
    ...(app.plugins || []),
    [
      "react-native-maps",
      {
        androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || "",
      },
    ],
  ],
});
