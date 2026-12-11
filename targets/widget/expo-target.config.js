/** Home screen widget (WidgetKit). Shares the app's App Group (app.json ios.entitlements). */
/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'NomwheelWidget',
  displayName: 'Nomwheel',
  bundleIdentifier: '.widget',
  deploymentTarget: '17.0',
  frameworks: ['SwiftUI', 'WidgetKit'],
  colors: {
    $accent: { light: '#C4381F', dark: '#FF6A4D' },
    $widgetBackground: { light: '#FFF8F1', dark: '#17110E' },
  },
  entitlements: {
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
