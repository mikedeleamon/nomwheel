import ExpoModulesCore
import Foundation
import UIKit
import WidgetKit

/// Keys shared with the widget (targets/widget) and the Siri intents (plugins/ios/NomwheelIntents.swift).
/// The App Group is derived from the bundle id by convention: group.<app bundle id>, as declared in app.json.
enum SharedKeys {
  static let widget = "widget"
  static let presets = "presets"
  static let launchRequest = "launchRequest"
  static let launchNotification = Notification.Name("NomwheelLaunchRequest")
}

private var appGroupID: String {
  "group." + (Bundle.main.bundleIdentifier ?? "com.ojostudio.nomwheel")
}

private var sharedDefaults: UserDefaults? {
  UserDefaults(suiteName: appGroupID)
}

public class NomwheelSharedModule: Module {
  private var observer: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("NomwheelShared")

    Events("onLaunchRequest")

    /// True when the App Group container exists (entitlement present), so the widget can read our data.
    Constant("appGroupAvailable") {
      FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroupID) != nil
    }

    /// Last pick + preset button for the home screen widget. Reloads the widget only when it changed.
    Function("setWidgetState") { (json: String) in
      guard let defaults = sharedDefaults else { return }
      if defaults.string(forKey: SharedKeys.widget) == json { return }
      defaults.set(json, forKey: SharedKeys.widget)
      WidgetCenter.shared.reloadAllTimelines()
    }

    /// Presets Siri can spin ("Spin Nomwheel for Date night").
    Function("setPresets") { (json: String) in
      guard let defaults = sharedDefaults else { return }
      if defaults.string(forKey: SharedKeys.presets) == json { return }
      defaults.set(json, forKey: SharedKeys.presets)
      // The App Shortcuts provider lives in the app target; tell it the preset names changed.
      if let bridge = NSClassFromString("NomwheelShortcutsBridge") {
        _ = (bridge as AnyObject).perform(NSSelectorFromString("refresh"))
      }
    }

    /// A spin requested by Siri / Shortcuts since the last call, as JSON. Cleared once read.
    Function("takeLaunchRequest") { () -> String? in
      guard let defaults = sharedDefaults, let json = defaults.string(forKey: SharedKeys.launchRequest) else {
        return nil
      }
      defaults.removeObject(forKey: SharedKeys.launchRequest)
      return json
    }

    /// The alternate app icon in use ("AppIcon-Diner"), or nil for the primary one.
    AsyncFunction("getAppIcon") { () -> String? in
      UIApplication.shared.alternateIconName
    }.runOnQueue(.main)

    /// Switch the home screen icon (nil = primary). iOS shows its own "icon changed" alert.
    /// Resolves false when alternate icons aren't supported or the switch failed.
    AsyncFunction("setAppIcon") { (name: String?, promise: Promise) in
      let app = UIApplication.shared
      guard app.supportsAlternateIcons else { return promise.resolve(false) }
      if app.alternateIconName == name { return promise.resolve(true) }
      app.setAlternateIconName(name) { error in
        promise.resolve(error == nil)
      }
    }.runOnQueue(.main)

    OnStartObserving {
      self.observer = NotificationCenter.default.addObserver(
        forName: SharedKeys.launchNotification, object: nil, queue: .main
      ) { [weak self] _ in
        self?.sendEvent("onLaunchRequest", [:])
      }
    }

    OnStopObserving {
      if let observer = self.observer {
        NotificationCenter.default.removeObserver(observer)
        self.observer = nil
      }
    }
  }
}
