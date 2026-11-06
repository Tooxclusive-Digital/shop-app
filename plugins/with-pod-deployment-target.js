// Raises every CocoaPods target to at least the app's minimum iOS version.
//
// Xcode 27 (EAS's "latest" iOS image since late Oct 2026) refuses a
// deployment target below iOS 15.0, and a few pods still declare older
// ones on their resource-bundle targets: react-native-svg's
// RNSVG-RNSVGFilters says 12.4, async-storage's resources bundle 13.4.
// Their podspecs set those, so react_native_post_install leaves them
// alone and the archive fails. This appends a step to the Podfile's
// post_install that lifts anything lower to MIN_IOS.
//
// Safe to drop once those pods ship podspecs at 15.0 or later.
const fs = require("fs");
const path = require("path");
const { withDangerousMod } = require("expo/config-plugins");

const MIN_IOS = "15.1";
const MARKER = "# @salescenta: raise pod deployment targets";

function addStep(podfile, minIos) {
  if (podfile.includes(MARKER)) return podfile;
  const step = [
    `    ${MARKER}`,
    "    installer.pods_project.targets.each do |target|",
    "      target.build_configurations.each do |build_config|",
    "        current = build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']",
    `        if current.nil? || Gem::Version.new(current) < Gem::Version.new('${minIos}')`,
    `          build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${minIos}'`,
    "        end",
    "      end",
    "    end",
  ].join("\n");
  // After react_native_post_install(...) so nothing it sets runs later.
  const rnCall = /(\n([ \t]*)react_native_post_install\([\s\S]*?\n\2\)\n)/;
  if (rnCall.test(podfile)) {
    return podfile.replace(rnCall, `$1${step}\n`);
  }
  const hook = /(post_install do \|installer\|\n)/;
  if (hook.test(podfile)) {
    return podfile.replace(hook, `$1${step}\n`);
  }
  throw new Error(
    "with-pod-deployment-target: no post_install block found in the Podfile",
  );
}

module.exports = function withPodDeploymentTarget(config, props = {}) {
  const minIos = props.minIos ?? MIN_IOS;
  return withDangerousMod(config, [
    "ios",
    async (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, "Podfile");
      const podfile = fs.readFileSync(file, "utf8");
      fs.writeFileSync(file, addStep(podfile, minIos));
      return cfg;
    },
  ]);
};

module.exports.addStep = addStep;
