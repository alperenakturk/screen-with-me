package com.moviemigo.phone

import android.annotation.SuppressLint
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/**
 * A word before a film starts. The phone brings it by itself, without us and without a server. Not to the second: that would
 * need a permission meant for alarm clocks. After the phone was switched off it needs the app to be opened once.
 */
internal object Reminders {
  private const val CHANNEL = "film"
  private const val MINUTE = 60_000L
  /** The phone may bring it any time within these ten minutes: about a quarter of an hour before the film. */
  private const val EARLY = 18 * MINUTE
  private const val WINDOW = 10 * MINUTE
  private const val LATE = 30 * MINUTE

  fun set(context: Context, before: Outside, now: Outside) {
    val alarms = context.getSystemService(AlarmManager::class.java) ?: return
    val wanted = now.films.filter { it.remind }
    for (film in before.films) if (film.remind && wanted.none { it.key == film.key && it.at == film.at }) {
      alarms.cancel(alarm(context, film.key, "early"))
      alarms.cancel(alarm(context, film.key, "sleep"))
      NotificationManagerCompat.from(context).cancel(film.key, 0)
    }
    for (film in wanted) {
      val at = film.at - EARLY
      if (at <= System.currentTimeMillis()) continue
      // The first comes in time while the phone is awake; only the second wakes one that has lain still for a while.
      alarms.setWindow(AlarmManager.RTC_WAKEUP, at, WINDOW, alarm(context, film.key, "early"))
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at + WINDOW / 2, alarm(context, film.key, "sleep"))
    }
    // The home screen shows the next film when this one has begun.
    now.films.minByOrNull { it.at }?.let { alarms.set(AlarmManager.RTC, it.at + 1000, alarm(context, "", "widget")) }
  }

  private fun alarm(context: Context, key: String, which: String): PendingIntent =
    PendingIntent.getBroadcast(
      context, 0, Intent(which, Uri.fromParts("moviemigo-film", key, null), context, ReminderReceiver::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

  // Whether it is allowed is asked right before, in a way the checker does not see.
  @SuppressLint("MissingPermission")
  fun bring(context: Context, key: String) {
    val outside = Outside.read(context)
    val film = outside.films.find { it.key == key && it.remind } ?: return
    context.getSystemService(AlarmManager::class.java)?.run { cancel(alarm(context, key, "early")); cancel(alarm(context, key, "sleep")) }
    val left = film.at - System.currentTimeMillis()
    val notes = NotificationManagerCompat.from(context)
    // Whoever sits in the room already sees the time there.
    if (left < -LATE || Outside.here == key || !notes.areNotificationsEnabled()) return
    notes.createNotificationChannel(NotificationChannel(CHANNEL, outside.word("channel", "Film time"), NotificationManager.IMPORTANCE_HIGH))
    val minutes = (left + MINUTE / 2) / MINUTE
    val words = when {
      minutes > 1 -> outside.word("soon").replace("{n}", "$minutes")
      left > -MINUTE -> outside.word("now")
      else -> outside.word("begun")
    }
    val note = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(R.drawable.phone_ticket).setColor(context.getColor(R.color.phone_gold))
      .setContentTitle(words).setAutoCancel(true)
      .setCategory(NotificationCompat.CATEGORY_REMINDER).setPriority(NotificationCompat.PRIORITY_HIGH)
      .setContentIntent(Door.pending(context, key)).setTimeoutAfter(maxOf(MINUTE, left + LATE))
    // A locked phone may hide what is private: then the room's name is left out.
    val open = note.build()
    notes.notify(key, 0, note.setContentText(film.name).setVisibility(NotificationCompat.VISIBILITY_PRIVATE).setPublicVersion(open).build())
  }
}

/** Closed to other apps: only the phone's own clock calls it. */
class ReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val key = intent.data?.schemeSpecificPart.orEmpty()
    if (intent.action == "widget") FilmWidget.draw(context, Outside.read(context)) else Reminders.bring(context, key)
  }
}
