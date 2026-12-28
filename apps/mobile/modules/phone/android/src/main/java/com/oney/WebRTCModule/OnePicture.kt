package com.oney.WebRTCModule

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageFormat
import android.graphics.Matrix
import android.graphics.Rect
import android.graphics.YuvImage
import android.util.Base64
import com.facebook.react.bridge.ReactContext
import org.webrtc.VideoFrame
import org.webrtc.VideoSink
import java.io.ByteArrayOutputStream
import java.util.concurrent.atomic.AtomicBoolean

/** So large is a face on the group photo at most. */
private const val SIDE = 640

/**
 * One picture of a camera that is on in the room, for the group photo at the end of an evening: as an address with the
 * picture in it, never a file. The library only draws moving pictures, so the next one is taken from the line itself.
 */
object OnePicture {
  /** `stream`: the address the library gave it. `done` hears `null` when no such camera is on. */
  fun take(context: ReactContext, stream: String, done: (String?) -> Unit) = libraryThread.execute {
    val track = context.getNativeModule(WebRTCModule::class.java)?.getStreamForReactTag(stream)?.videoTracks?.firstOrNull()
    if (track == null) { done(null); return@execute }
    val taken = AtomicBoolean()
    lateinit var sink: VideoSink
    sink = VideoSink { frame ->
      if (!taken.compareAndSet(false, true)) return@VideoSink
      // The picture belongs to the line only while this runs.
      val picture = try { address(frame) } catch (e: RuntimeException) { null }
      libraryThread.execute { try { track.removeSink(sink) } catch (e: IllegalStateException) { /* The camera went off meanwhile. */ } }
      done(picture)
    }
    track.addSink(sink)
  }

  private fun address(frame: VideoFrame): String? {
    val whole = frame.buffer
    val scale = minOf(1f, SIDE.toFloat() / maxOf(whole.width, whole.height))
    // Two by two points share one colour, so both sides are even.
    val (w, h) = listOf(whole.width, whole.height).map { ((it * scale).toInt() / 2 * 2).coerceAtLeast(2) }
    val small = whole.cropAndScale(0, 0, whole.width, whole.height, w, h)
    val plain = try { small.toI420() } finally { small.release() } ?: return null
    val bytes = ByteArray(w * h * 3 / 2)
    try {
      for (y in 0 until h) { plain.dataY.position(y * plain.strideY); plain.dataY.get(bytes, y * w, w) }
      var at = w * h
      for (y in 0 until h / 2) for (x in 0 until w / 2) {
        bytes[at++] = plain.dataV.get(y * plain.strideV + x)
        bytes[at++] = plain.dataU.get(y * plain.strideU + x)
      }
    } finally { plain.release() }
    val flat = ByteArrayOutputStream()
    YuvImage(bytes, ImageFormat.NV21, w, h, null).compressToJpeg(Rect(0, 0, w, h), 92, flat)
    val jpeg = if (frame.rotation == 0) flat.toByteArray() else {
      val lying = BitmapFactory.decodeByteArray(flat.toByteArray(), 0, flat.size()) ?: return null
      val turned = Bitmap.createBitmap(lying, 0, 0, w, h, Matrix().apply { postRotate(frame.rotation.toFloat()) }, true)
      ByteArrayOutputStream().also { turned.compress(Bitmap.CompressFormat.JPEG, 90, it) }.toByteArray()
    }
    return "data:image/jpeg;base64," + Base64.encodeToString(jpeg, Base64.NO_WRAP)
  }
}
