// Adds <queries><package .../></queries> to AndroidManifest.xml so Linking.canOpenURL() can see
// WhatsApp, Instagram, Facebook and X/Twitter on Android 11+ (package visibility).
// app.json has no schema field for this, so it is done here instead of under "android.queries".
const { withAndroidManifest } = require("expo/config-plugins");

module.exports = function withAndroidQueries(config, { packages = [] } = {}) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.queries = manifest.queries ?? [{}];
    const queries = manifest.queries[0];
    queries.package = queries.package ?? [];
    const existing = new Set(queries.package.map((p) => p.$["android:name"]));
    for (const name of packages) {
      if (existing.has(name)) continue;
      existing.add(name);
      queries.package.push({ $: { "android:name": name } });
    }
    return cfg;
  });
};
