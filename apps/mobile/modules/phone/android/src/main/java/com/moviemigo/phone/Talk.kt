package com.moviemigo.phone

import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.jstasks.HeadlessJsTaskConfig
import com.facebook.react.jstasks.HeadlessJsTaskContext

/**
 * Voice in the room: where the friends' voices come out, and a phone that goes on with it while it is locked. The voices
 * themselves are the WebRTC library's. Everything here runs on the main thread.
 */
internal object Talk {
  /** Voice was ended from outside our own pages: by the button of the note, or by the phone. */
  var onEnd: (() -> Unit)? = null
  private var on = false

  /** `mic`: my microphone is part of it. Only while the app is seen: Android gives nobody a microphone behind the user's back. */
  fun begin(context: Context, react: ReactContext?, mic: Boolean, words: Map<String, String>) {
    on = true
    Loud.begin(context, VOICE)
    Awake.begin(react, VOICE)
    val service = Intent(context, TalkService::class.java).putExtra(TalkService.MIC, mic)
    for ((key, word) in words) service.putExtra(key, word)
    // Refused where the app has just gone out of sight.
    try { context.startService(service) } catch (_: IllegalStateException) { onEnd?.invoke() }
  }

  fun end(context: Context) {
    on = false
    Loud.end(VOICE)
    Awake.end(VOICE)
    context.stopService(Intent(context, TalkService::class.java))
  }

  /** The service is gone although nobody here ended it. Without it the phone would silence us behind a locked screen, so voice ends too and everybody sees it. */
  fun gone() { if (on) onEnd?.invoke() }

  private const val VOICE = "voice"
}

/** Keeps our own code's clocks going while nobody sees the app: in voice, and while my screen is shown. Without a reason left it ends. */
internal object Awake {
  /** The task of that name in src/voice/phone-voice.ts. */
  private const val TASK = "MoviemigoTalk"
  private val why = mutableSetOf<String>()
  private var task: Pair<ReactContext, Int>? = null

  fun begin(react: ReactContext?, reason: String) {
    why += reason
    if (task == null && react != null) task = react to HeadlessJsTaskContext.getInstance(react).startTask(HeadlessJsTaskConfig(TASK, Arguments.createMap(), 0, true))
  }

  fun end(reason: String) {
    why -= reason
    if (why.isNotEmpty()) return
    task?.let { (react, id) -> HeadlessJsTaskContext.getInstance(react).finishTask(id) }
    task = null
  }
}

/** The loudspeaker for what comes from friends: their voices, and the sound of a screen they show. */
internal object Loud {
  private val why = mutableSetOf<String>()
  private var way: Way? = null

  fun begin(context: Context, reason: String) {
    why += reason
    if (way == null) way = Way(context.applicationContext).also { it.open() }
  }

  fun end(reason: String) {
    why -= reason
    if (why.isNotEmpty()) return
    way?.close()
    way = null
  }
}

/**
 * Friends come out of the loudspeaker next to the film; without this Android sends a voice to the small one at the ear. With
 * headphones nothing is changed: the film keeps its full sound and the voices are in them anyway. We never ask for the sound
 * alone ("audio focus"): that would stop the film.
 */
private class Way(context: Context) : AudioDeviceCallback() {
  private val audio = context.getSystemService(AudioManager::class.java)
  private val main = Handler(Looper.getMainLooper())
  private var loud: Boolean? = null
  // Another app's call, or the phone itself, may put the sound back while we still talk.
  private val modes = if (Build.VERSION.SDK_INT >= 31) AudioManager.OnModeChangedListener { if (it == AudioManager.MODE_NORMAL && loud == true) { loud = null; choose() } } else null

  fun open() {
    audio.registerAudioDeviceCallback(this, main)
    if (Build.VERSION.SDK_INT >= 31) modes?.let { audio.addOnModeChangedListener({ run -> main.post(run) }, it) }
    choose()
  }

  fun close() {
    audio.unregisterAudioDeviceCallback(this)
    if (Build.VERSION.SDK_INT >= 31) modes?.let { audio.removeOnModeChangedListener(it) }
    if (loud == true) quiet()
    loud = null
  }

  override fun onAudioDevicesAdded(added: Array<out AudioDeviceInfo>) = choose()
  override fun onAudioDevicesRemoved(removed: Array<out AudioDeviceInfo>) = choose()

  private fun choose() {
    val next = audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS).none { it.type in OWN }
    if (next == loud) return
    val before = loud
    loud = next
    if (next) speaker() else if (before != null) quiet()
  }

  private fun speaker() {
    audio.mode = AudioManager.MODE_IN_COMMUNICATION
    if (Build.VERSION.SDK_INT >= 31) {
      audio.availableCommunicationDevices.find { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }?.let { audio.setCommunicationDevice(it) }
    } else {
      @Suppress("DEPRECATION")
      audio.isSpeakerphoneOn = true
    }
  }

  private fun quiet() {
    if (Build.VERSION.SDK_INT >= 31) audio.clearCommunicationDevice()
    else @Suppress("DEPRECATION") { audio.isSpeakerphoneOn = false }
    audio.mode = AudioManager.MODE_NORMAL
  }

  private companion object {
    /** What somebody listens with instead of the phone's own loudspeaker. */
    @SuppressLint("InlinedApi")
    val OWN = setOf(
      AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_USB_HEADSET, AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
      AudioDeviceInfo.TYPE_HEARING_AID, AudioDeviceInfo.TYPE_BLE_HEADSET, AudioDeviceInfo.TYPE_BLE_SPEAKER,
    )
  }
}

/** While I am in voice the phone shows it, with a way out of it, and does not fall asleep over it. */
class TalkService : Service() {
  private var wake: PowerManager.WakeLock? = null

  override fun onBind(intent: Intent?): IBinder? = null

  @SuppressLint("WakelockTimeout")
  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == LEAVE) {
      Talk.onEnd?.invoke() ?: stopSelf()
      return START_NOT_STICKY
    }
    val word = { key: String -> intent?.getStringExtra(key).orEmpty() }
    val notes = getSystemService(NotificationManager::class.java)
    notes.createNotificationChannel(NotificationChannel(CHANNEL, word("channel").ifEmpty { "Voice" }, NotificationManager.IMPORTANCE_LOW))
    val open = packageManager.getLaunchIntentForPackage(packageName)?.let { PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE) }
    val leave = PendingIntent.getService(this, 0, Intent(LEAVE, null, this, TalkService::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val note = NotificationCompat.Builder(this, CHANNEL)
      .setSmallIcon(R.drawable.phone_voice).setColor(getColor(R.color.phone_gold))
      .setContentTitle(word("title")).setContentText(word("text"))
      .setCategory(NotificationCompat.CATEGORY_SERVICE).setOngoing(true).setShowWhen(false)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setContentIntent(open).addAction(0, word("leave"), leave)
      .build()
    val kind = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK or (if (intent?.getBooleanExtra(MIC, false) == true && Build.VERSION.SDK_INT >= 30) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE else 0)
    try {
      ServiceCompat.startForeground(this, 1, note, kind)
    } catch (_: RuntimeException) {
      // The app is no longer in front, or the microphone was taken back in this very moment.
      stopSelf()
      return START_NOT_STICKY
    }
    if (wake == null) wake = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "moviemigo:talk").apply { setReferenceCounted(false); acquire() }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    wake?.release()
    wake = null
    super.onDestroy()
    Talk.gone()
  }

  internal companion object {
    const val MIC = "mic"
    private const val LEAVE = "leave"
    private const val CHANNEL = "voice"
  }
}
