const app = require("./app.json").expo;

module.exports = () => ({
  ...app,
  extra: {
    ...app.extra,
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
