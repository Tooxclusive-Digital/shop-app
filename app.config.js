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
    googleServicesFile:
      process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json",
  },
});
