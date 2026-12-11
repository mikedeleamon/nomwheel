// Nomwheel home screen widget. Small: logo + Spin. Medium: last pick + Spin + a preset.
// Data comes from the app through the App Group (modules/nomwheel-shared, key "widget").
import SwiftUI
import WidgetKit

// MARK: - Data

struct WidgetState: Decodable {
  struct Pick: Decodable {
    let name: String
    let emoji: String
    /// Milliseconds since 1970.
    let at: Double
  }
  struct Preset: Decodable {
    let id: String
    let name: String
    let emoji: String
  }
  let lastPick: Pick?
  let preset: Preset?

  /// group.<app bundle id>: the widget's bundle id is <app bundle id>.widget.
  static var appGroup: String {
    let id = Bundle.main.bundleIdentifier ?? "com.ojostudio.nomwheel.widget"
    return "group." + id.components(separatedBy: ".").dropLast().joined(separator: ".")
  }

  static func load() -> WidgetState? {
    guard let json = UserDefaults(suiteName: appGroup)?.string(forKey: "widget"),
          let data = json.data(using: .utf8)
    else { return nil }
    return try? JSONDecoder().decode(WidgetState.self, from: data)
  }

  static let sample = WidgetState(
    lastPick: Pick(name: "Uno Dos Tacos", emoji: "🌮", at: Date().timeIntervalSince1970 * 1000 - 86_400_000),
    preset: Preset(id: "date", name: "Date night", emoji: "🕯️")
  )
}

struct Entry: TimelineEntry {
  let date: Date
  let state: WidgetState?
}

struct Provider: TimelineProvider {
  func placeholder(in context: Context) -> Entry {
    Entry(date: Date(), state: .sample)
  }

  func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
    completion(Entry(date: Date(), state: context.isPreview ? (WidgetState.load() ?? .sample) : WidgetState.load()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
    // The app reloads the widget after each pick. Refresh at midnight so "Today" becomes "Yesterday".
    let now = Date()
    let midnight = Calendar.current.startOfDay(for: now.addingTimeInterval(86_400))
    completion(Timeline(entries: [Entry(date: now, state: WidgetState.load())], policy: .after(midnight)))
  }
}

// MARK: - Look

/// Mirrors src/theme/index.ts (same WCAG AA text pairs).

struct Palette {
  let background, surface, text, textMuted, primary, primaryText, primarySoft: Color
  let wheel: [Color]

  static func of(_ scheme: ColorScheme) -> Palette {
    scheme == .dark
      ? Palette(
        background: Color(hex: 0x17110E), surface: Color(hex: 0x221A15), text: Color(hex: 0xF8EEE6),
        textMuted: Color(hex: 0xB3A194), primary: Color(hex: 0xFF6A4D), primaryText: Color(hex: 0x1A0F0A),
        primarySoft: Color(hex: 0x4A2219),
        wheel: [0xFF6A4D, 0xFFB840, 0x4CC27E, 0x5A9BF0, 0xB47AD0, 0xF08AAD, 0x2EC4C4, 0xFF9562].map { Color(hex: $0) })
      : Palette(
        background: Color(hex: 0xFFF8F1), surface: .white, text: Color(hex: 0x2A1A12),
        textMuted: Color(hex: 0x7D6A5E), primary: Color(hex: 0xC4381F), primaryText: .white,
        primarySoft: Color(hex: 0xFDEAE5),
        wheel: [0xE8492F, 0xF4A21B, 0x2E9E5B, 0x3B7DD8, 0x9B59B6, 0xE86A92, 0x14A3A3, 0xF07B3F].map { Color(hex: $0) })
  }
}

extension Color {
  init(hex: UInt32) {
    self.init(
      red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)
  }
}

/// The Nomwheel logo (same geometry as src/components/Logo.tsx): rim, 16 colored spokes, empty hub.
struct LogoView: View {
  let palette: Palette
  let size: CGFloat

  var body: some View {
    let unit = size / 220
    ZStack {
      Circle().fill(palette.primary)
      ZStack {
        Circle().fill(palette.surface)
        ForEach(0..<8, id: \.self) { i in
          Rectangle()
            .fill(palette.wheel[i % palette.wheel.count].opacity(0.9))
            .frame(width: 14 * unit, height: size)
            .rotationEffect(.degrees(Double(i) * 22.5))
        }
      }
      .clipShape(Circle())
      .padding(6 * unit)
      Circle().fill(palette.primary).frame(width: 76 * unit, height: 76 * unit)
      Circle().fill(palette.surface).frame(width: 68 * unit, height: 68 * unit)
    }
    .frame(width: size, height: size)
    .accessibilityHidden(true)
  }
}

enum Links {
  static let spin = URL(string: "nomwheel://spin")!

  static func preset(_ id: String) -> URL {
    var parts = URLComponents(string: "nomwheel://spin")!
    parts.queryItems = [URLQueryItem(name: "preset", value: id)]
    return parts.url ?? spin
  }
}

func relativeDay(_ ms: Double, now: Date) -> String {
  let date = Date(timeIntervalSince1970: ms / 1000)
  let cal = Calendar.current
  if cal.isDate(date, inSameDayAs: now) { return "Today" }
  if let yesterday = cal.date(byAdding: .day, value: -1, to: now), cal.isDate(date, inSameDayAs: yesterday) {
    return "Yesterday"
  }
  let days = cal.dateComponents([.day], from: cal.startOfDay(for: date), to: cal.startOfDay(for: now)).day ?? 0
  let f = DateFormatter()
  f.setLocalizedDateFormatFromTemplate(days < 7 ? "EEEE" : "MMM d")
  return f.string(from: date)
}

// MARK: - Views

struct SmallView: View {
  let palette: Palette

  var body: some View {
    VStack(spacing: 10) {
      LogoView(palette: palette, size: 78)
      Label("Spin", systemImage: "arrow.triangle.2.circlepath")
        .font(.system(size: 15, weight: .heavy, design: .rounded))
        .foregroundStyle(palette.primaryText)
        .padding(.horizontal, 16)
        .padding(.vertical, 7)
        .background(Capsule().fill(palette.primary))
    }
    .widgetURL(Links.spin)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("Spin the Nomwheel")
  }
}

struct MediumView: View {
  let palette: Palette
  let state: WidgetState?
  let now: Date

  var body: some View {
    HStack(spacing: 14) {
      VStack(alignment: .leading, spacing: 4) {
        HStack(spacing: 6) {
          LogoView(palette: palette, size: 22)
          Text(state?.lastPick == nil ? "NOMWHEEL" : "LAST PICK")
            .font(.system(size: 11, weight: .heavy))
            .tracking(0.8)
            .foregroundStyle(palette.textMuted)
        }
        Spacer(minLength: 0)
        if let pick = state?.lastPick {
          Text("\(pick.emoji) \(pick.name)")
            .font(.system(size: 19, weight: .heavy, design: .rounded))
            .foregroundStyle(palette.text)
            .lineLimit(2)
            .minimumScaleFactor(0.8)
          Text(relativeDay(pick.at, now: now))
            .font(.system(size: 13, weight: .semibold))
            .foregroundStyle(palette.textMuted)
        } else {
          Text("Where are we eating?")
            .font(.system(size: 18, weight: .heavy, design: .rounded))
            .foregroundStyle(palette.text)
            .lineLimit(2)
          Text("Let the wheel decide.")
            .font(.system(size: 13, weight: .semibold))
            .foregroundStyle(palette.textMuted)
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      .accessibilityElement(children: .combine)

      VStack(spacing: 8) {
        Link(destination: Links.spin) {
          button("Spin", systemImage: "arrow.triangle.2.circlepath", filled: true)
        }
        .accessibilityLabel("Spin the wheel")
        if let preset = state?.preset {
          Link(destination: Links.preset(preset.id)) {
            button("\(preset.emoji) \(preset.name)", systemImage: nil, filled: false)
          }
          .accessibilityLabel("Spin for \(preset.name)")
        }
      }
      .frame(width: 136)
    }
    .padding(.vertical, 2)
  }

  private func button(_ title: String, systemImage: String?, filled: Bool) -> some View {
    HStack(spacing: 6) {
      if let systemImage { Image(systemName: systemImage) }
      Text(title).lineLimit(1).minimumScaleFactor(0.75)
    }
    .font(.system(size: 14, weight: .heavy, design: .rounded))
    .foregroundStyle(filled ? palette.primaryText : palette.primary)
    .frame(maxWidth: .infinity, minHeight: 44)
    .padding(.horizontal, 8)
    .background(Capsule().fill(filled ? palette.primary : palette.primarySoft))
  }
}

struct NomwheelWidgetView: View {
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var scheme
  let entry: Entry

  var body: some View {
    let palette = Palette.of(scheme)
    Group {
      if family == .systemSmall {
        SmallView(palette: palette)
      } else {
        MediumView(palette: palette, state: entry.state, now: entry.date)
      }
    }
    .containerBackground(palette.background, for: .widget)
  }
}

struct NomwheelWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "NomwheelWidget", provider: Provider()) { entry in
      NomwheelWidgetView(entry: entry)
    }
    .configurationDisplayName("Nomwheel")
    .description("Spin from your Home Screen and see your last pick.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

@main
struct NomwheelWidgets: WidgetBundle {
  var body: some Widget {
    NomwheelWidget()
  }
}
