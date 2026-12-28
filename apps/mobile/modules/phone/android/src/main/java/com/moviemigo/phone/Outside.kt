package com.moviemigo.phone

import android.content.Context
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** A film that is planned in one of the rooms (src/core/outside.ts). */
internal class Film(val key: String, val name: String, val at: Long, val remind: Boolean)

/** What our own code last said is to be seen outside the app. Kept, because the phone asks for it when the app is closed. */
internal class Outside private constructor(private val data: JSONObject) {
  val language: String get() = data.optString("language", "en")
  val films: List<Film> get() = data.optJSONArray("films").objects().map { Film(it.optString("key"), it.optString("name"), it.optLong("at"), it.optBoolean("remind")) }
  val here: String? get() = if (data.isNull("here")) null else data.optString("here")
  val known: List<String> get() = data.optJSONArray("known").let { all -> List(all?.length() ?: 0) { all!!.optString(it) } }
  val rooms: List<Pair<String, String>> get() = data.optJSONArray("rooms").objects().map { it.optString("key") to it.optString("name") }

  fun word(name: String, otherwise: String = ""): String = data.optJSONObject("words")?.optString(name)?.takeIf { it.isNotEmpty() } ?: otherwise

  companion object {
    private const val FILE = "outside"
    private const val WHAT = "what"
    private const val LONGEST = 60_000
    /** The category of modules/phone's share targets (res/xml/phone_share_targets.xml). */
    private val ROOM = setOf("com.moviemigo.phone.ROOM")

    /** After the phone was switched off its clock has forgotten our reminders, although nothing has changed. */
    private var started = false

    /** The room somebody is in, as long as the app runs. A kept one would silence reminders after the app is gone. */
    @Volatile var here: String? = null
      private set

    private fun store(context: Context) = context.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    fun read(context: Context): Outside =
      Outside(try { JSONObject(store(context).getString(WHAT, null) ?: "{}") } catch (_: JSONException) { JSONObject() })

    fun show(context: Context, json: String) {
      if (json.length > LONGEST) return
      val next = Outside(try { JSONObject(json) } catch (_: JSONException) { return })
      here = next.here
      val store = store(context)
      if (started && store.getString(WHAT, null) == json) return
      started = true
      val before = read(context)
      store.edit().putString(WHAT, json).apply()
      next.shortcuts(context)
      Reminders.set(context, before, next)
      FilmWidget.draw(context, next)
    }
  }

  /** The app's icon, held: "New room" and the newest rooms. The same rooms stand in the phone's "share". */
  private fun shortcuts(context: Context) {
    val fresh = ShortcutInfoCompat.Builder(context, Door.NEW)
      .setShortLabel(word("fresh", "New room"))
      .setIcon(IconCompat.createWithResource(context, R.drawable.phone_new))
      .setIntent(Door.intent(context, Door.NEW)).setRank(0).build()
    val rooms = rooms.mapIndexed { i, (key, name) ->
      ShortcutInfoCompat.Builder(context, key)
        .setShortLabel(name.ifBlank { "Moviemigo" })
        .setIcon(IconCompat.createWithResource(context, R.drawable.phone_room))
        .setIntent(Door.intent(context, key)).setRank(i + 1)
        .setCategories(ROOM).setLongLived(true).build()
    }
    try {
      ShortcutManagerCompat.setDynamicShortcuts(context, listOf(fresh) + rooms)
      // Somebody may have put a room on the home screen itself. Its icon ends when the room leaves the list.
      val gone = ShortcutManagerCompat.getShortcuts(context, ShortcutManagerCompat.FLAG_MATCH_PINNED or ShortcutManagerCompat.FLAG_MATCH_CACHED)
        .map { it.id }.filter { it != Door.NEW && it !in known }
      if (gone.isNotEmpty()) {
        ShortcutManagerCompat.disableShortcuts(context, gone, word("gone"))
        ShortcutManagerCompat.removeLongLivedShortcuts(context, gone)
      }
    } catch (_: RuntimeException) {
      // The phone is locked, or takes no more changes for a while: the next one brings it.
    }
  }
}

private fun JSONArray?.objects(): List<JSONObject> = List(this?.length() ?: 0) { this!!.optJSONObject(it) }.filterNotNull()
