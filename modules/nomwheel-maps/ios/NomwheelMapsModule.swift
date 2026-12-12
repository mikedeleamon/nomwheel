import CoreLocation
import ExpoModulesCore
import MapKit

/// Where to look. Without coordinates, search isn't biased to a region.
struct SearchOptions: Record {
  @Field var latitude: Double?
  @Field var longitude: Double?
  /// Search radius in meters.
  @Field var radius: Double = 8000
  @Field var limit: Int = 25
}

/// A static map of one spot, for the result screen.
struct SnapshotOptions: Record {
  @Field var latitude: Double = 0
  @Field var longitude: Double = 0
  /// Points.
  @Field var width: Double = 320
  @Field var height: Double = 170
  @Field var dark: Bool = false
  /// Meters shown top to bottom.
  @Field var span: Double = 700
  /// Pin color, "#RRGGBB".
  @Field var pinColor: String = "#C4381F"
}

/// Apple MapKit place search (free, on-device API, no key). See docs/PRODUCT_SPEC.md §3.1 and §5.
public class NomwheelMapsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("NomwheelMaps")

    /// Places matching free text ("thai", "Joe's Pizza"), food and drink only.
    AsyncFunction("search") { (query: String, options: SearchOptions) -> [[String: Any]] in
      try await MapSearch.run(
        query: query,
        latitude: options.latitude,
        longitude: options.longitude,
        radius: options.radius,
        limit: options.limit
      )
    }

    /// Restaurants around a point. With a query ("sushi"), only matching places.
    AsyncFunction("nearby") { (query: String?, options: SearchOptions) -> [[String: Any]] in
      try await MapSearch.run(
        query: query,
        latitude: options.latitude,
        longitude: options.longitude,
        radius: options.radius,
        limit: options.limit,
        requireRegion: true
      )
    }

    /// A MapKit snapshot of a spot with a pin, saved as a PNG in Caches; returns its file URL.
    AsyncFunction("snapshot") { (options: SnapshotOptions) -> String in
      try await MapSnapshot.run(options)
    }
  }
}

enum MapSnapshot {
  static let scale: CGFloat = 3

  @MainActor
  static func run(_ o: SnapshotOptions) async throws -> String {
    let name = String(
      format: "nomwheel-map-%.5f_%.5f_%.0fx%.0f_%.0f_%@_%@.png",
      o.latitude, o.longitude, o.width, o.height, o.span, o.dark ? "d" : "l",
      o.pinColor.replacingOccurrences(of: "#", with: ""))
    let url = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent(name)
    if FileManager.default.fileExists(atPath: url.path) { return url.absoluteString }

    let center = CLLocationCoordinate2D(latitude: o.latitude, longitude: o.longitude)
    let size = CGSize(width: o.width, height: o.height)
    let options = MKMapSnapshotter.Options()
    options.region = MKCoordinateRegion(
      center: center, latitudinalMeters: o.span, longitudinalMeters: o.span * o.width / max(o.height, 1))
    options.size = size
    options.pointOfInterestFilter = .excludingAll
    let style: UIUserInterfaceStyle = o.dark ? .dark : .light
    if #available(iOS 17.0, *) {
      options.traitCollection = UITraitCollection { traits in
        traits.userInterfaceStyle = style
        traits.displayScale = scale
      }
    } else {
      options.traitCollection = UITraitCollection(traitsFrom: [
        UITraitCollection(userInterfaceStyle: style), UITraitCollection(displayScale: scale),
      ])
    }

    let shot = try await MKMapSnapshotter(options: options).start()
    let format = UIGraphicsImageRendererFormat()
    format.scale = scale
    let pin = color(o.pinColor)
    let image = UIGraphicsImageRenderer(size: size, format: format).image { _ in
      shot.image.draw(at: .zero)
      let p = shot.point(for: center)
      let r: CGFloat = 9
      let dot = CGRect(x: p.x - r, y: p.y - r, width: r * 2, height: r * 2)
      UIColor.black.withAlphaComponent(0.25).setFill()
      UIBezierPath(ovalIn: dot.insetBy(dx: -4, dy: -4).offsetBy(dx: 0, dy: 1.5)).fill()
      UIColor.white.setFill()
      UIBezierPath(ovalIn: dot.insetBy(dx: -3.5, dy: -3.5)).fill()
      pin.setFill()
      UIBezierPath(ovalIn: dot).fill()
    }
    guard let data = image.pngData() else { throw SnapshotError() }
    try data.write(to: url, options: .atomic)
    return url.absoluteString
  }

  static func color(_ hex: String) -> UIColor {
    let v = UInt32(hex.replacingOccurrences(of: "#", with: ""), radix: 16) ?? 0xC4381F
    return UIColor(
      red: CGFloat((v >> 16) & 0xFF) / 255, green: CGFloat((v >> 8) & 0xFF) / 255,
      blue: CGFloat(v & 0xFF) / 255, alpha: 1)
  }

  struct SnapshotError: Error {}
}

enum MapSearch {
  static let foodCategories: [MKPointOfInterestCategory] = [
    .restaurant, .cafe, .bakery, .brewery, .winery, .foodMarket,
  ]

  @MainActor
  static func run(
    query: String?,
    latitude: Double?,
    longitude: Double?,
    radius: Double,
    limit: Int,
    requireRegion: Bool = false
  ) async throws -> [[String: Any]] {
    let filter = MKPointOfInterestFilter(including: foodCategories)
    var center: CLLocationCoordinate2D?
    if let lat = latitude, let lng = longitude {
      center = CLLocationCoordinate2D(latitude: lat, longitude: lng)
    }
    if requireRegion && center == nil {
      throw Exception(name: "NoLocation", description: "A location is needed to search nearby")
    }

    let search: MKLocalSearch
    let text = query?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    if text.isEmpty {
      guard let center else { return [] }
      let request = MKLocalPointsOfInterestRequest(center: center, radius: radius)
      request.pointOfInterestFilter = filter
      search = MKLocalSearch(request: request)
    } else {
      let request = MKLocalSearch.Request()
      request.naturalLanguageQuery = text
      request.resultTypes = .pointOfInterest
      request.pointOfInterestFilter = filter
      if let center {
        request.region = MKCoordinateRegion(center: center, latitudinalMeters: radius * 2, longitudinalMeters: radius * 2)
      }
      search = MKLocalSearch(request: request)
    }

    do {
      let response = try await search.start()
      return response.mapItems.prefix(max(1, limit)).map(export)
    } catch let error as MKError where error.code == .placemarkNotFound {
      return []
    }
  }

  static func export(_ item: MKMapItem) -> [String: Any] {
    var out: [String: Any] = ["name": item.name ?? "Unnamed place"]
    if #available(iOS 26.0, *) {
      out["latitude"] = item.location.coordinate.latitude
      out["longitude"] = item.location.coordinate.longitude
      if let address = item.addressRepresentations?.fullAddress(includingRegion: false, singleLine: true)
        ?? item.address?.fullAddress
      {
        out["address"] = address
      }
    } else {
      let placemark = item.placemark
      out["latitude"] = placemark.coordinate.latitude
      out["longitude"] = placemark.coordinate.longitude
      let street = [placemark.subThoroughfare, placemark.thoroughfare].compactMap { $0 }.joined(separator: " ")
      let line = [street, placemark.locality ?? ""].filter { !$0.isEmpty }.joined(separator: ", ")
      if !line.isEmpty { out["address"] = line }
    }
    if #available(iOS 18.0, *), let id = item.identifier {
      out["id"] = id.rawValue
    }
    if let phone = item.phoneNumber { out["phone"] = phone }
    if let url = item.url { out["url"] = url.absoluteString }
    if let category = item.pointOfInterestCategory { out["category"] = category.rawValue }
    return out
  }
}
