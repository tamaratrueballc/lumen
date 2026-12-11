package app.lumen.storecountry

import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.GetBillingConfigParams
import com.android.billingclient.api.PendingPurchasesParams
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Returns the country of the user's Google Play account (ISO 3166-1 alpha-2, e.g. "GB"),
 * or null if Play cannot tell (no Play Store, not signed in, error). Never starts a purchase.
 */
class StoreCountryModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LumenStoreCountry")

    AsyncFunction("getStorefrontCountryAsync") { promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.resolve(null)
      } else {
        val settled = AtomicBoolean(false)
        val client = BillingClient.newBuilder(context)
          .setListener { _, _ -> }
          .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
          .build()

        fun finish(country: String?) {
          if (settled.compareAndSet(false, true)) {
            client.endConnection()
            promise.resolve(country)
          }
        }

        client.startConnection(object : BillingClientStateListener {
          override fun onBillingSetupFinished(result: BillingResult) {
            if (result.responseCode != BillingClient.BillingResponseCode.OK) {
              finish(null)
              return
            }
            client.getBillingConfigAsync(GetBillingConfigParams.newBuilder().build()) { configResult, config ->
              finish(if (configResult.responseCode == BillingClient.BillingResponseCode.OK) config?.countryCode else null)
            }
          }

          override fun onBillingServiceDisconnected() {
            finish(null)
          }
        })
      }
    }
  }
}
