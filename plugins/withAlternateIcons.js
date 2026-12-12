// iOS alternate app icons, one per theme (assets/icons/<themeId>/, drawn by scripts/make-icons.py).
// Each becomes an app icon set "AppIcon-<ThemeId>" in the asset catalog (light, dark and tinted), and
// Xcode lists them in Info.plist (CFBundleAlternateIcons) from ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES.
// The app switches icons with modules/nomwheel-shared setAppIcon(); the default theme is the primary icon.
const fs = require('fs');
const path = require('path');
const { IOSConfig, withDangerousMod, withXcodeProject } = require('expo/config-plugins');

const VARIANTS = [
  { file: 'icon.png', out: 'icon-1024.png' },
  { file: 'icon-dark.png', out: 'icon-dark-1024.png', appearance: 'dark' },
  { file: 'icon-tinted.png', out: 'icon-tinted-1024.png', appearance: 'tinted' },
];

/** "nightMarket" -> "AppIcon-NightMarket". Must match iconNameFor() in src/lib/appIcon.ts. */
function iconName(themeId) {
  return `AppIcon-${themeId[0].toUpperCase()}${themeId.slice(1)}`;
}

function themeIds(projectRoot) {
  const dir = path.join(projectRoot, 'assets', 'icons');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((d) => fs.existsSync(path.join(dir, d, 'icon.png')))
    .sort();
}

module.exports = function withAlternateIcons(config) {
  config = withDangerousMod(config, [
    'ios',
    (cfg) => {
      const { projectRoot, platformProjectRoot } = cfg.modRequest;
      const projectName = IOSConfig.XcodeUtils.getProjectName(projectRoot);
      const catalog = path.join(platformProjectRoot, projectName, 'Images.xcassets');
      for (const id of themeIds(projectRoot)) {
        const set = path.join(catalog, `${iconName(id)}.appiconset`);
        fs.mkdirSync(set, { recursive: true });
        const images = [];
        for (const v of VARIANTS) {
          const src = path.join(projectRoot, 'assets', 'icons', id, v.file);
          if (!fs.existsSync(src)) continue;
          fs.copyFileSync(src, path.join(set, v.out));
          images.push({
            filename: v.out,
            idiom: 'universal',
            platform: 'ios',
            size: '1024x1024',
            ...(v.appearance ? { appearances: [{ appearance: 'luminosity', value: v.appearance }] } : null),
          });
        }
        fs.writeFileSync(
          path.join(set, 'Contents.json'),
          JSON.stringify({ images, info: { version: 1, author: 'nomwheel' } }, null, 2),
        );
      }
      return cfg;
    },
  ]);

  return withXcodeProject(config, (cfg) => {
    const names = themeIds(cfg.modRequest.projectRoot).map(iconName);
    if (!names.length) return cfg;
    const projectName = IOSConfig.XcodeUtils.getProjectName(cfg.modRequest.projectRoot);
    const configs = cfg.modResults.pbxXCBuildConfigurationSection();
    for (const key of Object.keys(configs)) {
      const settings = configs[key].buildSettings;
      // Only the app target (not the widget extension).
      if (!settings || String(settings.INFOPLIST_FILE).replace(/"/g, '') !== `${projectName}/Info.plist`) continue;
      settings.ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = `"${names.join(' ')}"`;
      settings.ASSETCATALOG_COMPILER_INCLUDE_ALL_APPICON_ASSETS = 'NO';
    }
    return cfg;
  });
};
