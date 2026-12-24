import ExpoModulesCore
import StoreKit

/// One-time purchases (theme packs, All Looks) with StoreKit 2. Everything happens on the phone: Apple signs
/// each transaction and StoreKit verifies it here, so there's no server and no third-party SDK.
public class NomwheelStoreModule: Module {
  private var updates: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("NomwheelStore")

    Events("onEntitlementsChanged")

    OnCreate {
      // Purchases finished elsewhere (Ask to Buy approved, Family Sharing, a refund, another device).
      self.updates = Task.detached { [weak self] in
        for await result in Transaction.updates {
          if case .verified(let transaction) = result {
            await transaction.finish()
          }
          let owned = await NomwheelStoreModule.ownedProductIDs()
          self?.sendEvent("onEntitlementsChanged", ["owned": owned])
        }
      }
    }

    OnDestroy {
      self.updates?.cancel()
    }

    /// The App Store's products for these ids, with prices formatted for the user's storefront.
    /// Ids the store doesn't know are left out.
    AsyncFunction("getProducts") { (ids: [String]) async throws -> [[String: Any]] in
      let products = try await Product.products(for: ids)
      return products.map { p in
        [
          "id": p.id,
          "displayName": p.displayName,
          "displayPrice": p.displayPrice,
          "price": NSDecimalNumber(decimal: p.price).doubleValue,
          "familyShareable": p.isFamilyShareable,
        ]
      }
    }

    /// Buy one product. Resolves "purchased", "pending" (Ask to Buy, or waiting on the bank) or "cancelled".
    AsyncFunction("purchase") { (id: String) async throws -> String in
      guard let product = try await Product.products(for: [id]).first else {
        throw Exception(name: "ProductNotFound", description: "The App Store doesn't offer \(id) right now.")
      }
      switch try await product.purchase() {
      case .success(let verification):
        guard case .verified(let transaction) = verification else {
          throw Exception(name: "Unverified", description: "The App Store couldn't confirm this purchase.")
        }
        await transaction.finish()
        return "purchased"
      case .pending:
        return "pending"
      case .userCancelled:
        return "cancelled"
      @unknown default:
        return "cancelled"
      }
    }

    /// Product ids this Apple ID (or its family) owns right now: verified and not refunded.
    AsyncFunction("ownedProducts") { () async -> [String] in
      await NomwheelStoreModule.ownedProductIDs()
    }

    /// Restore purchases: ask the App Store to sync (may ask the user to sign in), then report what's owned.
    AsyncFunction("restore") { () async throws -> [String] in
      try await AppStore.sync()
      return await NomwheelStoreModule.ownedProductIDs()
    }
  }

  static func ownedProductIDs() async -> [String] {
    var ids: [String] = []
    for await result in Transaction.currentEntitlements {
      if case .verified(let transaction) = result, transaction.revocationDate == nil {
        ids.append(transaction.productID)
      }
    }
    return ids
  }
}
