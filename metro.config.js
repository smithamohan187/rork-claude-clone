//const { getDefaultConfig } = require("expo/metro-config");
//const { withRorkMetro } = require("@rork-ai/toolkit-sdk/metro");

//const config = getDefaultConfig(__dirname);

//module.exports = withRorkMetro(config);
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// The Next.js website lives in web/ and is not part of the app: keep Metro from crawling it
// (its node_modules is huge and its package.json can clash with the app's).
const webFolder = path.join(__dirname, 'web').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
config.resolver.blockList = [].concat(config.resolver.blockList ?? [], new RegExp(`^${webFolder}[\\\\/].*`));

let finalConfig = config;
if (!process.env.EAS_BUILD) {
  const { withRorkMetro } = require("@rork-ai/toolkit-sdk/metro");
  finalConfig = withRorkMetro(config);
}

module.exports = finalConfig;
