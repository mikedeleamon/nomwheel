// Local purchase testing: copies store/Nomwheel.storekit (every product, US prices) next to the Xcode
// project and selects it in the app scheme's Run action. It's not added to any target, so it never ships.
// StoreKit testing only applies when the app is launched from Xcode (Product › Run), not `expo run:ios`.
const fs = require('fs');
const path = require('path');
const { IOSConfig, withDangerousMod } = require('expo/config-plugins');

const FILE = 'Nomwheel.storekit';

module.exports = function withStoreKitConfig(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const { projectRoot, platformProjectRoot } = cfg.modRequest;
      const projectName = IOSConfig.XcodeUtils.getProjectName(projectRoot);
      fs.copyFileSync(path.join(projectRoot, 'store', FILE), path.join(platformProjectRoot, projectName, FILE));

      const scheme = path.join(platformProjectRoot, `${projectName}.xcodeproj`, 'xcshareddata', 'xcschemes', `${projectName}.xcscheme`);
      if (!fs.existsSync(scheme)) return cfg;
      let xml = fs.readFileSync(scheme, 'utf8');
      if (!xml.includes('StoreKitConfigurationFileReference')) {
        // Relative to the .xcodeproj, as Xcode itself writes it.
        const ref = `      <StoreKitConfigurationFileReference\n         identifier = "../${projectName}/${FILE}">\n      </StoreKitConfigurationFileReference>\n`;
        xml = xml.replace(/(<LaunchAction[\s\S]*?)(\s*<\/LaunchAction>)/, (_, body, end) => `${body}\n${ref.trimEnd()}${end}`);
        fs.writeFileSync(scheme, xml);
      }
      return cfg;
    },
  ]);
};
