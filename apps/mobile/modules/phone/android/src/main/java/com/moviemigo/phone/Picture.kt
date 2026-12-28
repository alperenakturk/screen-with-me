package com.moviemigo.phone

import android.app.Activity
import android.content.ClipData
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import androidx.core.content.FileProvider
import java.io.File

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

  fun forget(folder: File) { File(folder, FOLDER).deleteRecursively() }
}
