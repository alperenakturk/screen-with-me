package com.moviemigo.phone

import android.app.Activity
import android.content.Intent
import android.os.Bundle

/** The text another app handed over, until our own code takes it. In memory only: gone with the app. */
internal object SharedText {
  private const val LONGEST = 2000
  private var text: String? = null

  @Synchronized fun put(next: CharSequence?) { text = next?.take(LONGEST)?.toString()?.takeIf { it.isNotBlank() } }

  @Synchronized fun take(): String? = text.also { text = null }
}

/** Any app may start it, with anything in it: it reads one text and decides nothing. */
class ShareActivity : Activity() {
  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    if (intent?.action == Intent.ACTION_SEND) {
      SharedText.put(try { intent.getCharSequenceExtra(Intent.EXTRA_TEXT) } catch (_: RuntimeException) { null })
      packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }
    finish()
  }
}
