package com.moviemigo.phone

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.os.SystemClock
import android.text.format.DateFormat
import android.view.View
import android.widget.RemoteViews
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/** A ticket on the home screen: the next film, in which room, and what is left. Without a film it makes a new room. */
class FilmWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = draw(context, Outside.read(context))

  companion object {
    private const val DAY = 86_400_000L

    internal fun draw(context: Context, outside: Outside) {
      val manager = AppWidgetManager.getInstance(context) ?: return
      val ids = manager.getAppWidgetIds(ComponentName(context, FilmWidget::class.java))
      if (ids.isNotEmpty()) manager.updateAppWidget(ids, view(context, outside))
    }

    private fun view(context: Context, outside: Outside): RemoteViews {
      val now = System.currentTimeMillis()
      val film = outside.films.filter { it.at > now }.minByOrNull { it.at }
      val views = RemoteViews(context.packageName, R.layout.phone_film)
      views.setOnClickPendingIntent(R.id.phone_film, Door.pending(context, film?.key ?: Door.NEW))
      views.setTextViewText(R.id.phone_film_head, if (film == null) "Moviemigo" else outside.word("next", "Next film"))
      views.setTextViewText(R.id.phone_film_time, if (film == null) outside.word("none", "No film planned yet") else whenWords(context, outside, film.at, now))
      views.setTextViewText(R.id.phone_film_room, film?.name ?: outside.word("fresh", "New room"))
      val left = film?.let { it.at - now }
      val counts = left != null && left < DAY
      views.setViewVisibility(R.id.phone_film_left, if (counts) View.VISIBLE else View.GONE)
      views.setChronometer(R.id.phone_film_left, SystemClock.elapsedRealtime() + (left ?: 0), null, counts)
      return views
    }

    /** "Today 21:00", "Friday 21:00", in the app's language and with the phone's way of writing the hour. */
    private fun whenWords(context: Context, outside: Outside, at: Long, now: Long): String {
      val language = Locale.forLanguageTag(outside.language)
      val day = { time: Long -> Calendar.getInstance().run { timeInMillis = time; get(Calendar.YEAR) * 1000 + get(Calendar.DAY_OF_YEAR) } }
      val name = when (day(at)) {
        day(now) -> outside.word("today", "Today")
        day(Calendar.getInstance().run { timeInMillis = now; add(Calendar.DAY_OF_YEAR, 1); timeInMillis }) -> outside.word("tomorrow", "Tomorrow")
        else -> SimpleDateFormat("EEEE", language).format(Date(at))
      }
      return "$name ${SimpleDateFormat(if (DateFormat.is24HourFormat(context)) "HH:mm" else "h:mm a", language).format(Date(at))}"
    }
  }
}
