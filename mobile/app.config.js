const app = require("./app.json").expo;

module.exports = () => ({
  ...app,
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
