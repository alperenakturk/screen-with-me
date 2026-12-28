package com.moviemigo.phone

import android.app.Activity
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.RemoteViews
import android.widget.Toast
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent
import androidx.browser.customtabs.CustomTabsService

/**
 * YouTube itself in the phone's own browser, over the app, with one button of ours in the browser's lower bar. The page is
 * the browser's: we put nothing into it and see nothing of it. Only a tap on the button hands us the address of the open page.
 */
internal object Browse {
  const val NONE = "none"
  /** An address with something to play: a video, a Short, a live one or a playlist. */
  private val PLAYS = Regex("[?&](v|list)=[\\w-]{6,}|/(shorts|live)/[\\w-]{6,}")

  private fun browser(context: Context): String? {
    CustomTabsClient.getPackageName(context, null)?.let { return it }
    return context.packageManager.queryIntentServices(Intent(CustomTabsService.ACTION_CUSTOM_TABS_CONNECTION), 0).firstOrNull()?.serviceInfo?.packageName
  }

  fun can(context: Context): Boolean = browser(context) != null

  fun open(activity: Activity, address: String, add: String, none: String) {
    val bar = RemoteViews(activity.packageName, R.layout.phone_browse).apply { setTextViewText(R.id.phone_browse_add, add) }
    // The browser writes the page's address into it, so it has to stay open to changes; it leads to our own closed door only.
    val back = PendingIntent.getActivity(
      activity, 0, Intent(activity, BrowsedActivity::class.java).putExtra(NONE, none).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
    )
    val night = activity.getColor(R.color.phone_ink)
    CustomTabsIntent.Builder()
      .setDefaultColorSchemeParams(CustomTabColorSchemeParams.Builder().setToolbarColor(night).setNavigationBarColor(night).build())
      .setSecondaryToolbarViews(bar, intArrayOf(R.id.phone_browse_add), back)
      .setUrlBarHidingEnabled(false)
      .setShowTitle(false)
      .build()
      .apply { intent.setPackage(browser(activity)) }
      .launchUrl(activity, Uri.parse(address))
  }

  /** The address, if there is something to play on YouTube behind it. */
  fun played(address: Uri?): String? {
    val host = address?.host ?: return null
    val ours = host == "youtube.com" || host.endsWith(".youtube.com")
    return address.toString().takeIf { address.scheme == "https" && ours && PLAYS.containsMatchIn(it) }
  }
}

/** Behind our button in the browser's bar. Closed to other apps: only that browser was handed the key to it. */
class BrowsedActivity : Activity() {
  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    val address = Browse.played(intent?.data)
    if (address == null) {
      Toast.makeText(applicationContext, intent?.getStringExtra(Browse.NONE), Toast.LENGTH_LONG).show()
    } else {
      SharedText.put(address)
      openApp()
    }
    finish()
  }
}
