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
  /// The app's theme, one color set per appearance ("#RRGGBB"). Missing: the default (Gumball).
  struct ThemeColors: Decodable {
    let background, surface, text, textMuted, primary, primaryText, primaryInk, primarySoft, rim, outline: String
    let wheel: [String]
  }
  struct Theme: Decodable {
    let light: ThemeColors
    let dark: ThemeColors
    let line: Double
  }
  let lastPick: Pick?
  let preset: Preset?
  var theme: Theme? = nil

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

/// The app's theme colors (src/theme/themes.ts), sent with the widget data. The built-in fallback is Gumball.

struct Palette {
  let background, surface, text, textMuted, primary, primaryText, primaryInk, primarySoft, rim, outline: Color
  let wheel: [Color]
  /// Outline width on buttons; 0 = none.
  let line: CGFloat

  static func of(_ scheme: ColorScheme, theme: WidgetState.Theme?) -> Palette {
    let dark = scheme == .dark
    if let theme {
      let c = dark ? theme.dark : theme.light
      let wheel = c.wheel.map { Color(hexString: $0) }
      return Palette(
        background: Color(hexString: c.background), surface: Color(hexString: c.surface),
        text: Color(hexString: c.text), textMuted: Color(hexString: c.textMuted),
        primary: Color(hexString: c.primary), primaryText: Color(hexString: c.primaryText),
        primaryInk: Color(hexString: c.primaryInk), primarySoft: Color(hexString: c.primarySoft),
        rim: Color(hexString: c.rim), outline: Color(hexString: c.outline),
        wheel: wheel.isEmpty ? [Color(hexString: c.primary)] : wheel, line: CGFloat(theme.line))
    }
    return dark
      ? Palette(
        background: Color(hex: 0x1A1530), surface: Color(hex: 0x262043), text: Color(hex: 0xF6F2FF),
        textMuted: Color(hex: 0xBDB4DC), primary: Color(hex: 0xFF7B7B), primaryText: Color(hex: 0x111111),
        primaryInk: Color(hex: 0xFF9F9F), primarySoft: Color(hex: 0x4A2437), rim: Color(hex: 0xEFEAFF),
        outline: Color(hex: 0xEFEAFF),
        wheel: [0xFF6B6B, 0xFFD93D, 0x4ECDC4, 0x6A55E6, 0xFF9FF3, 0x1DD1A1, 0xFF9F43, 0x54A0FF].map { Color(hex: $0) },
        line: 2.5)
      : Palette(
        background: Color(hex: 0xE8DEFF), surface: .white, text: Color(hex: 0x111111),
        textMuted: Color(hex: 0x463C5E), primary: Color(hex: 0xFF6B6B), primaryText: Color(hex: 0x111111),
        primaryInk: Color(hex: 0xA8201A), primarySoft: Color(hex: 0xFFE1E1), rim: Color(hex: 0x111111),
        outline: Color(hex: 0x111111),
        wheel: [0xFF6B6B, 0xFFD93D, 0x4ECDC4, 0x6C5CE7, 0xFF9FF3, 0x1DD1A1, 0xFF9F43, 0x54A0FF].map { Color(hex: $0) },
        line: 2.5)
  }
}

extension Color {
  init(hex: UInt32) {
    self.init(
      red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)
  }

  /// "#RRGGBB"; anything else is black.
  init(hexString: String) {
    self.init(hex: UInt32(hexString.trimmingCharacters(in: CharacterSet(charactersIn: "#")), radix: 16) ?? 0)
  }
}

/// The Nomwheel logo (same geometry as src/components/Logo.tsx): rim, 16 colored spokes, empty hub.
struct LogoView: View {
  let palette: Palette
  let size: CGFloat

  var body: some View {
    let unit = size / 220
    ZStack {
      Circle().fill(palette.rim)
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
      Circle().fill(palette.rim).frame(width: 76 * unit, height: 76 * unit)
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
        .overlay(Capsule().strokeBorder(palette.outline, lineWidth: palette.line))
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
    .foregroundStyle(filled ? palette.primaryText : palette.primaryInk)
    .frame(maxWidth: .infinity, minHeight: 44)
    .padding(.horizontal, 8)
    .background(Capsule().fill(filled ? palette.primary : palette.primarySoft))
    .overlay(Capsule().strokeBorder(palette.outline, lineWidth: palette.line))
  }
}

struct NomwheelWidgetView: View {
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var scheme
  let entry: Entry

  var body: some View {
    let palette = Palette.of(scheme, theme: entry.state?.theme)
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
