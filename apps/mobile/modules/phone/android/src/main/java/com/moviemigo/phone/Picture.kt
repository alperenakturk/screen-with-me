package com.moviemigo.phone

import android.app.Activity
import android.content.ClipData
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Build
import android.provider.MediaStore
import android.view.View
import androidx.annotation.RequiresApi
import androidx.core.content.FileProvider
import java.io.File
import java.io.IOException

/** Hands one picture to the app somebody picks in "share", and nothing else of ours. */
class PictureProvider : FileProvider(R.xml.phone_pictures)

internal object Picture {
  private const val FOLDER = "tickets"

  fun draw(view: View): Bitmap = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888).also { view.draw(Canvas(it)) }

  /** Always the same file, so no old tickets pile up. */
  fun keep(activity: Activity, picture: Bitmap): File =
    File(File(activity.cacheDir, FOLDER).apply { mkdirs() }, "moviemigo.png").also { file ->
      file.outputStream().use { picture.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

  fun share(activity: Activity, file: File, words: String) {
    val address = FileProvider.getUriForFile(activity, "${activity.packageName}.pictures", file)
    val send = Intent(Intent.ACTION_SEND).setType("image/png")
      .putExtra(Intent.EXTRA_STREAM, address).putExtra(Intent.EXTRA_TEXT, words)
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    // The phone's own "share" page shows the picture too.
    send.clipData = ClipData.newRawUri(null, address)
    activity.startActivity(Intent.createChooser(send, null))
  }

  /** Among the phone's own pictures, in a folder of our name. From Android 10 on no permission is asked for one's own picture. */
  @RequiresApi(Build.VERSION_CODES.Q)
  fun toGallery(context: Context, picture: Bitmap, name: String) {
    val about = ContentValues().apply {
      put(MediaStore.Images.Media.DISPLAY_NAME, name)
      put(MediaStore.Images.Media.MIME_TYPE, "image/png")
      put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Moviemigo")
      put(MediaStore.Images.Media.IS_PENDING, 1)
    }
    val store = context.contentResolver
    val file = store.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), about) ?: throw IOException("no place")
    try {
      (store.openOutputStream(file) ?: throw IOException("no file")).use { if (!picture.compress(Bitmap.CompressFormat.PNG, 100, it)) throw IOException("not written") }
      store.update(file, ContentValues().apply { put(MediaStore.Images.Media.IS_PENDING, 0) }, null, null)
    } catch (e: Exception) {
      // No half picture stays behind.
      store.delete(file, null, null)
      throw e
    }
  }

  fun forget(folder: File) { File(folder, FOLDER).deleteRecursively() }
}
