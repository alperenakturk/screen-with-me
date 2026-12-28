package com.moviemigo.phone

import android.app.Activity
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle

/** Which door outside the app somebody came through, until our own code takes it. In memory only: gone with the app. */
internal object Door {
  const val NEW = "new"
  private const val SCHEME = "moviemigo-door"
  private val KEY = Regex("[\\w-]{1,32}")
  private var key: String? = null
  private var shared = false

  /** `shared`: another app stands behind it, so anybody may have written it. */
  @Synchronized fun put(next: String?, shared: Boolean) {
    key = next?.takeIf { KEY.matches(it) }
    this.shared = shared
  }

  @Synchronized fun take(): Map<String, Any>? = key?.let { mapOf("key" to it, "shared" to shared) }.also { key = null }

  fun intent(context: Context, key: String): Intent =
    Intent(Intent.ACTION_VIEW, Uri.fromParts(SCHEME, key, null), context, DoorActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

  fun pending(context: Context, key: String): PendingIntent =
    PendingIntent.getActivity(context, 0, intent(context, key), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
}

internal fun Activity.openApp() {
  packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
}

/** Behind the held icon, the widget and a reminder. Closed to other apps: only the phone starts it, in our name. */
class DoorActivity : Activity() {
  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    Door.put(intent?.data?.schemeSpecificPart, shared = false)
    openApp()
    finish()
  }
}
