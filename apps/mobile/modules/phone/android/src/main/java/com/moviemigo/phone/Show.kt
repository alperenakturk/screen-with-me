package com.moviemigo.phone

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import com.facebook.react.bridge.ReactContext
import com.oney.WebRTCModule.WebRTCModuleOptions

/**
 * My screen, shown to the room (card APP42). The WebRTC library asks Android for it and holds the service Android demands
 * meanwhile. Its note is plain English and leads nowhere, so ours is put in its place: what others see, and a way to end it.
 */
internal object Show {
  private const val SCREEN = "screen"
  /** The library's own channel: made here first, it has our name and makes no sound. */
  private const val CHANNEL = "OngoingConferenceChannel"

  /** Ended by the button of the note. */
  var onEnd: (() -> Unit)? = null

  /** Before Android asks: from now on our own code goes on while something else is seen. */
  fun begin(context: Context, react: ReactContext?, channel: String) {
    WebRTCModuleOptions.getInstance().enableMediaProjectionService = true
    context.getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(CHANNEL, channel, NotificationManager.IMPORTANCE_LOW))
    Awake.begin(react, SCREEN)
  }

  /** The screen is seen: the library's service runs, and its note becomes ours. */
  fun note(context: Context, words: Map<String, String>) {
    val notes = context.getSystemService(NotificationManager::class.java)
    val id = notes.activeNotifications.find { it.notification.channelId == CHANNEL }?.id ?: return
    val open = context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE) }
    val end = PendingIntent.getBroadcast(context, 0, Intent(context, ShowReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    notes.notify(id, NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(R.drawable.ic_notification).setColor(context.getColor(R.color.phone_gold))
      .setContentTitle(words["title"].orEmpty()).setContentText(words["text"].orEmpty())
      .setCategory(NotificationCompat.CATEGORY_SERVICE).setOngoing(true).setShowWhen(false)
      .setContentIntent(open).addAction(0, words["end"].orEmpty(), end)
      .build())
  }

  fun end() = Awake.end(SCREEN)
}

/** "Stop" in the note. */
class ShowReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) { Show.onEnd?.invoke() }
}
