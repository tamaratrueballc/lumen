import ExpoModulesCore
import StoreKit

/// Returns the country of the user's App Store account (ISO 3166-1 alpha-3, e.g. "GBR"),
/// or nil if StoreKit cannot tell. No purchase, sign-in prompt or network request of ours.
public class StoreCountryModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LumenStoreCountry")

    AsyncFunction("getStorefrontCountryAsync") { () async -> String? in
      return await Storefront.current?.countryCode
    }
  }
}
