package com.moviemigo.phone

import android.webkit.CookieManager
import android.webkit.WebStorage
import android.webkit.WebView
import androidx.webkit.WebStorageCompat
import androidx.webkit.WebViewFeature
import com.facebook.drawee.backends.pipeline.Fresco
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PhoneModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MoviemigoPhone")
    Function("takeSharedText") { SharedText.take() }

    // "Delete my Moviemigo data": the pictures of videos that were looked at, and what YouTube's page left in this app. The
    // phone's browser has its own store and keeps it.
    AsyncFunction("clearTraces") { promise: Promise ->
      Fresco.getImagePipeline().clearCaches()
      if (WebViewFeature.isFeatureSupported(WebViewFeature.DELETE_BROWSING_DATA)) {
        WebStorageCompat.deleteBrowsingData(WebStorage.getInstance()) { promise.resolve(null) }
      } else {
        // An older web view: all but what the page keeps in its service worker.
        WebStorage.getInstance().deleteAllData()
        CookieManager.getInstance().run { removeAllCookies(null); flush() }
        val view = WebView(appContext.reactContext ?: throw Exceptions.ReactContextLost())
        view.clearCache(true)
        view.destroy()
        promise.resolve(null)
      }
    }.runOnQueue(Queues.MAIN)
  }
}
