// Siri & Shortcuts for Nomwheel (App Intents). Copied into the app target by plugins/withAppIntents.js.
// Keys and the App Group must match modules/nomwheel-shared/ios/NomwheelSharedModule.swift.
import AppIntents
import Foundation

private enum Shared {
  /// group.<app bundle id>, as declared in app.json (ios.entitlements).
  static var defaults: UserDefaults? {
    UserDefaults(suiteName: "group." + (Bundle.main.bundleIdentifier ?? "com.ojostudio.nomwheel"))
  }
  static let presetsKey = "presets"
  static let launchKey = "launchRequest"
  static let launchNotification = Notification.Name("NomwheelLaunchRequest")
}

// MARK: - Presets as a Siri parameter

struct PresetEntity: AppEntity {
  static let typeDisplayRepresentation: TypeDisplayRepresentation = "Preset"
  static let defaultQuery = PresetQuery()

  let id: String
  let name: String

  var displayRepresentation: DisplayRepresentation {
    DisplayRepresentation(title: "\(name)")
  }

  /// Presets the app last shared (id + name), in the app's order.
  static func all() -> [PresetEntity] {
    guard let json = Shared.defaults?.string(forKey: Shared.presetsKey),
          let data = json.data(using: .utf8),
          let items = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]]
    else { return [] }
    return items.compactMap { item in
      guard let id = item["id"] as? String, let name = item["name"] as? String else { return nil }
      return PresetEntity(id: id, name: name)
    }
  }
}

struct PresetQuery: EntityQuery {
  func entities(for identifiers: [String]) async throws -> [PresetEntity] {
    PresetEntity.all().filter { identifiers.contains($0.id) }
  }

  func suggestedEntities() async throws -> [PresetEntity] {
    PresetEntity.all()
  }
}

// MARK: - Spin

struct SpinIntent: AppIntent {
  static let title: LocalizedStringResource = "Spin the wheel"
  static let description = IntentDescription("Opens Nomwheel and spins the wheel: your usual spin, or a preset.")
  static let openAppWhenRun = true

  @Parameter(title: "Preset", description: "Leave empty for your usual spin (set in Nomwheel Settings).")
  var preset: PresetEntity?

  static var parameterSummary: some ParameterSummary {
    Summary("Spin the wheel with \(\.$preset)")
  }

  @MainActor
  func perform() async throws -> some IntentResult {
    var request: [String: Any] = ["at": Date().timeIntervalSince1970 * 1000]
    if let preset { request["presetId"] = preset.id }
    if let data = try? JSONSerialization.data(withJSONObject: request),
       let json = String(data: data, encoding: .utf8) {
      Shared.defaults?.set(json, forKey: Shared.launchKey)
    }
    // If the app is already running, JS hears about it right away; otherwise it reads it at launch.
    NotificationCenter.default.post(name: Shared.launchNotification, object: nil)
    return .result()
  }
}

// MARK: - App Shortcuts (Siri phrases; Apple requires the app name in each)

struct NomwheelShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: SpinIntent(),
      phrases: [
        "Spin \(.applicationName)",
        "Where are we eating in \(.applicationName)",
        "Where should we eat in \(.applicationName)",
        "Spin \(.applicationName) for \(\.$preset)",
        "\(.applicationName) \(\.$preset)",
      ]
    )
  }
}

/// Lets the NomwheelShared module (a separate pod) refresh the preset names Siri listens for.
@objc(NomwheelShortcutsBridge)
final class NomwheelShortcutsBridge: NSObject {
  @objc static func refresh() {
    NomwheelShortcuts.updateAppShortcutParameters()
  }
}
