const app = require("./app.json").expo;

const tenantSlug = (process.env.EXPO_PUBLIC_TENANT_SLUG || process.env.EXPO_PUBLIC_TENANT_ID || app.slug || "ts-kitchen")
  .toLowerCase()
  .replace(/[^a-z0-9-]/g, "-");
const tenantId = (process.env.EXPO_PUBLIC_TENANT_ID || tenantSlug).toLowerCase();
const appName = process.env.EXPO_PUBLIC_APP_NAME || app.name || "TS Kitchen";
const appSlug = process.env.EXPO_PUBLIC_APP_SLUG || tenantSlug;
const safeScheme = (process.env.EXPO_PUBLIC_APP_SCHEME || tenantSlug).toLowerCase().replace(/[^a-z0-9+.-]/g, "-");
const defaultPackage = `in.foodordersystem.r${tenantSlug.replace(/-/g, ".r")}`;

module.exports = () => ({
  ...app,
  name: appName,
  slug: appSlug,
  scheme: safeScheme,
  ios: {
    ...app.ios,
    bundleIdentifier: process.env.EXPO_PUBLIC_IOS_BUNDLE_IDENTIFIER || defaultPackage,
  },
  android: {
    ...app.android,
    package: process.env.EXPO_PUBLIC_ANDROID_PACKAGE || defaultPackage,
  },
  extra: {
    ...app.extra,
    tenantId,
    tenantSlug,
    appName,
    eas: {
      ...app.extra?.eas,
      projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID || app.extra?.eas?.projectId,
    },
  },
  plugins: [
    ...(app.plugins || []),
    ["react-native-maps", { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || "" }],
  ],
});
