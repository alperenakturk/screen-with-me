package com.moviemigo.phone

import android.content.Context
import android.media.AudioAttributes
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/**
 * "Hold a hand": a hum while the other one holds, a heartbeat while both do. Every call ends by itself within a second or so,
 * so nothing goes on when the screens behind it are gone. It counts as touch feedback: a phone that has that off stays still.
 */
internal object Hand {
  private val HUM = longArrayOf(0, 28, 34, 28, 34, 28, 34, 28, 34, 28, 34, 28, 34, 28, 34, 28, 34, 28, 34, 28, 34, 28, 34, 28)
  /** The two strokes of one heartbeat, the second one softer. */
  private val BEAT = longArrayOf(0, 70, 130, 45)

  fun play(context: Context, what: String) {
    val motor = motor(context) ?: return
    if (!motor.hasVibrator()) return
    val fine = motor.hasAmplitudeControl()
    val effect = when (what) {
      "hum" -> if (fine) VibrationEffect.createOneShot(1080, 60) else VibrationEffect.createWaveform(HUM, -1)
      "beat" -> if (fine) VibrationEffect.createWaveform(BEAT, intArrayOf(0, 210, 0, 120), -1) else VibrationEffect.createWaveform(BEAT, -1)
      else -> return motor.cancel()
    }
    if (Build.VERSION.SDK_INT >= 33) {
      motor.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_TOUCH))
    } else {
      @Suppress("DEPRECATION")
      motor.vibrate(effect, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).build())
    }
  }

  private fun motor(context: Context): Vibrator? =
    if (Build.VERSION.SDK_INT >= 31) context.getSystemService(VibratorManager::class.java)?.defaultVibrator
    else context.getSystemService(Vibrator::class.java)
}
