// Wraps app.json so googleServicesFile can be resolved at build time.
//
// app.json is static, so "$GOOGLE_SERVICES_JSON" would be taken as a
// literal filename — EAS then reports google-services.json missing.
// The file is gitignored (it's Firebase config, not source), so EAS
// builds receive it through the GOOGLE_SERVICES_JSON file env var
// instead, which arrives as a path to the uploaded file.
//
// Locally that var is unset, so we fall back to the on-disk copy and
// `expo run:android` keeps working.
const appJson = require("./app.json");

module.exports = ({ config }) => ({
  ...config,
  ...appJson.expo,
  android: {
    ...appJson.expo.android,
    // Android's own version track, separate from iOS (app.json's
    // `expo.version`, 1.1.1 as of Oct 2026): Android started at 1.0.0
    // rather than inheriting the iOS number.
    //
    // Bump THIS for Android releases and `expo.version` in app.json for
    // iOS. Bumping only app.json now leaves Android on a stale version.
    version: "2.0.1",
    googleServicesFile:
      process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json",
  },
});
