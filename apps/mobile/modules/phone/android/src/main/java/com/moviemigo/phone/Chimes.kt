package com.moviemigo.phone

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool

/**
 * The sounds of the foyer. They count as the phone's own small sounds: its silent switch and its volume for those are theirs
 * too, and they never ask the film to be quiet or to stop.
 */
internal object Chimes {
  private val FILES = mapOf(
    "join" to R.raw.phone_join, "leave" to R.raw.phone_leave, "message" to R.raw.phone_message, "reaction" to R.raw.phone_reaction,
    "next_short" to R.raw.phone_next_short, "invite_tear" to R.raw.phone_invite_tear, "film_start" to R.raw.phone_film_start,
    "your_turn" to R.raw.phone_your_turn, "win" to R.raw.phone_win, "error" to R.raw.phone_error,
  )
  private val sounds = HashMap<String, Int>()
  private val ready = HashSet<Int>()
  /** Asked for before they were read from the app; they play as soon as they are. */
  private val asked = HashMap<Int, Float>()
  private val pool by lazy {
    SoundPool.Builder().setMaxStreams(3).setAudioAttributes(
      AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build(),
    ).build().apply {
      setOnLoadCompleteListener { pool, sound, status ->
        val loud = synchronized(this@Chimes) { if (status == 0) ready.add(sound); asked.remove(sound) }
        if (status == 0 && loud != null) pool.play(sound, loud, loud, 1, 0, 1f)
      }
    }
  }

  @Synchronized
  fun play(context: Context, name: String, loud: Float) {
    val file = FILES[name] ?: return
    if (context.getSystemService(AudioManager::class.java)?.ringerMode != AudioManager.RINGER_MODE_NORMAL) return
    val sound = sounds.getOrPut(name) { pool.load(context, file, 1) }
    if (sound in ready) pool.play(sound, loud, loud, 1, 0, 1f) else asked[sound] = loud
  }
}
