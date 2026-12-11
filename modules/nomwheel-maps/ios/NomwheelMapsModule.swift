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
  }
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
