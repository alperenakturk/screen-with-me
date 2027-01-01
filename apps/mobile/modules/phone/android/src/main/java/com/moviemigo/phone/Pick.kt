package com.moviemigo.phone

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import android.util.Base64
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import java.io.ByteArrayOutputStream
import java.io.IOException
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * One picture for the chat (card APP43), out of the phone's own chooser: the app sees that one and no other, so it needs no
 * permission. It is drawn anew and made as small as the website makes it (shared/sticker-file.ts), which also leaves behind
 * where and when it was taken. A GIF would lose its movement, so it goes as it is and our own code cleans it.
 */
internal object Pick {
  const val CODE = 4311
  /** STICKER_MAX_CHARS in shared/protocol.ts. */
  private const val MOST = 280_000
  /** What a picture is for. An emoji (card APP56) is never seen larger; the names in a list (card APP54) must stay sharp, and that picture stays in the phone. */
  enum class What(val steps: List<Pair<Int, Int>>, val most: Int) {
    CHAT(listOf(1024 to 80, 800 to 72, 640 to 65, 480 to 60), MOST), EMOJI(listOf(160 to 85), MOST), LIST(listOf(2600 to 88, 2000 to 80), 6_000_000);

    companion object { fun of(name: String) = entries.firstOrNull { it.name.lowercase() == name } ?: CHAT }
  }

  class TooBig : IOException("too_big")

  fun intent(context: Context): Intent = PickVisualMedia().createIntent(context, PickVisualMediaRequest(PickVisualMedia.ImageOnly))

  /** As an address with the picture in it. */
  fun read(context: Context, uri: Uri, what: What): String {
    if (what != What.LIST && context.contentResolver.getType(uri) == "image/gif") {
      val bytes = context.contentResolver.openInputStream(uri)?.use { file ->
        val room = ByteArrayOutputStream()
        val part = ByteArray(16_384)
        while (true) {
          val n = file.read(part)
          if (n < 0) break
          room.write(part, 0, n)
          // As letters it is a third longer. What is far too large is not read to its end.
          if (room.size() > MOST) throw TooBig()
        }
        room.toByteArray()
      } ?: throw IOException("no file")
      return "data:image/gif;base64,${Base64.encodeToString(bytes, Base64.NO_WRAP)}"
    }
    val picture = decode(context, uri, what.steps.first().first)
    try {
      for ((side, quality) in what.steps) {
        val scale = minOf(1f, side.toFloat() / max(picture.width, picture.height))
        val small = if (scale < 1f) Bitmap.createScaledBitmap(picture, max(1, (picture.width * scale).roundToInt()), max(1, (picture.height * scale).roundToInt()), true) else picture
        val out = ByteArrayOutputStream()
        @Suppress("DEPRECATION")
        small.compress(if (Build.VERSION.SDK_INT >= 30) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP, quality, out)
        if (small !== picture) small.recycle()
        val address = "data:image/webp;base64,${Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)}"
        if (address.length <= what.most) return address
      }
    } finally { picture.recycle() }
    throw TooBig()
  }

  /** Upright, and never much larger than needed: a camera's full picture would fill the memory. */
  private fun decode(context: Context, uri: Uri, side: Int): Bitmap {
    if (Build.VERSION.SDK_INT >= 28) {
      return ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, uri)) { decoder, info, _ ->
        decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        val scale = side.toFloat() / max(info.size.width, info.size.height)
        if (scale < 1f) decoder.setTargetSize(max(1, (info.size.width * scale).roundToInt()), max(1, (info.size.height * scale).roundToInt()))
      }
    }
    val open = { context.contentResolver.openInputStream(uri) ?: throw IOException("no file") }
    val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    open().use { BitmapFactory.decodeStream(it, null, size) }
    var step = 1
    while (max(size.outWidth, size.outHeight) / (step * 2) >= side) step *= 2
    val picture = open().use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = step }) } ?: throw IOException("no picture")
    val turned = when (open().use { ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL) }) {
      ExifInterface.ORIENTATION_ROTATE_90 -> 90f
      ExifInterface.ORIENTATION_ROTATE_180 -> 180f
      ExifInterface.ORIENTATION_ROTATE_270 -> 270f
      else -> return picture
    }
    return Bitmap.createBitmap(picture, 0, 0, picture.width, picture.height, Matrix().apply { postRotate(turned) }, true)
  }
}
