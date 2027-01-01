package com.moviemigo.phone

import android.app.Activity
import android.graphics.Bitmap
import android.os.Handler
import android.os.Looper
import android.os.Build
import android.view.View
import android.webkit.CookieManager
import android.webkit.WebStorage
import android.webkit.WebView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.core.app.NotificationManagerCompat
import androidx.webkit.WebStorageCompat
import androidx.webkit.WebViewFeature
import com.facebook.drawee.backends.pipeline.Fresco
import com.facebook.react.bridge.ReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.oney.WebRTCModule.OnePicture
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException

private class NoPictureException(why: String) : CodedException("ERR_NO_PICTURE", why, null)

/** A no to Android's question is an answer; a screen that could not be opened is a fault. */
private class DeclinedException : CodedException("ERR_DECLINED", "no", null)
private class NoScreenException(why: String) : CodedException("ERR_NO_SCREEN", why, null)

private class NoFileException(large: Boolean, why: String) : CodedException(if (large) "ERR_TOO_BIG" else "ERR_PICK", why, null)

private const val STREAM = "stream"

class PhoneModule : Module() {
  /** Android's question is open: what to answer, and how large the picture may be. */
  private var asked: Pair<Promise, Float>? = null
  private var picking: Pair<Promise, Boolean>? = null
  private val context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  /** One of our views as a picture. */
  private fun drawn(tag: Int): Bitmap {
    val view: View = (context as? ReactContext)?.let { UIManagerHelper.getUIManagerForReactTag(it, tag)?.resolveView(tag) }
      ?: throw NoPictureException("no such view")
    if (view.width == 0 || view.height == 0) throw NoPictureException("the view has no size")
    return Picture.draw(view)
  }

  override fun definition() = ModuleDefinition {
    Name("MoviemigoPhone")
    Function("takeSharedText") { SharedText.take() }
    Function("takeDoor") { Door.take() }

    // Voice in the room, and my screen shown to it. "talkEnd", "showEnd": ended from outside our pages.
    Events("talkEnd", "showEnd")
    AsyncFunction("talk") { mic: Boolean, words: Map<String, String> ->
      Talk.onEnd = { sendEvent("talkEnd") }
      Talk.begin(context, context as? ReactContext, mic, words)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("hush") { -> Talk.end(context) }.runOnQueue(Queues.MAIN)
    OnDestroy { appContext.reactContext?.let { context -> Handler(Looper.getMainLooper()).post { Talk.onEnd = null; Show.onEnd = null; Talk.end(context); Show.end(); Loud.end(STREAM) } } }
    // The sound of a friend's screen, which comes the way voices do.
    AsyncFunction("hear") { on: Boolean -> if (on) Loud.begin(context, STREAM) else Loud.end(STREAM) }.runOnQueue(Queues.MAIN)
    AsyncFunction("show") { channel: String ->
      Show.onEnd = { sendEvent("showEnd") }
      Show.begin(context, context as? ReactContext, channel)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("showOpen") { scale: Double, promise: Promise ->
      val activity = appContext.throwingActivity
      asked?.first?.reject(DeclinedException())
      asked = promise to scale.toFloat()
      try { Screen.ask(activity) } catch (e: RuntimeException) { asked = null; promise.reject(NoScreenException(e.javaClass.simpleName)) }
    }.runOnQueue(Queues.MAIN)
    OnActivityResult { activity, answer ->
      val given = answer.data?.takeIf { answer.resultCode == Activity.RESULT_OK }
      when (answer.requestCode) {
        Screen.CODE -> {
          val (promise, scale) = asked ?: return@OnActivityResult
          asked = null
          val react = context as? ReactContext
          if (given == null || react == null) promise.reject(DeclinedException())
          else Screen.open(react, activity, given, scale) { id -> if (id != null) promise.resolve(id) else promise.reject(NoScreenException("not opened")) }
        }
        Pick.CODE -> {
          val (promise, emoji) = picking ?: return@OnActivityResult
          picking = null
          val file = given?.data ?: return@OnActivityResult promise.resolve(null)
          // Making it small takes a moment; the screen must not stand still for it.
          Thread {
            try { promise.resolve(Pick.read(activity.applicationContext, file, emoji)) }
            catch (e: Pick.TooBig) { promise.reject(NoFileException(true, "too big")) }
            // A file that is no picture, or one another app no longer lets us read.
            catch (e: Exception) { promise.reject(NoFileException(false, e.javaClass.simpleName)) }
            catch (e: OutOfMemoryError) { promise.reject(NoFileException(true, "memory")) }
          }.start()
        }
      }
    }
    // One picture for the chat, or a small one for an emoji, as an address with the picture in it; null: nobody chose one.
    AsyncFunction("pickPicture") { emoji: Boolean, promise: Promise ->
      val activity = appContext.throwingActivity
      picking?.first?.resolve(null)
      picking = promise to emoji
      try { activity.startActivityForResult(Pick.intent(activity), Pick.CODE) } catch (e: RuntimeException) { picking = null; promise.reject(NoFileException(false, e.javaClass.simpleName)) }
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("showNote") { words: Map<String, String> -> Show.note(context, words) }.runOnQueue(Queues.MAIN)
    AsyncFunction("showOver") { -> Show.end() }.runOnQueue(Queues.MAIN)

    Function("canBrowse") { Browse.can(context) }
    AsyncFunction("browse") { address: String, add: String, none: String -> Browse.open(appContext.throwingActivity, address, add, none) }.runOnQueue(Queues.MAIN)

    // "Hold a hand": "hum", "beat", or anything else to be still.
    Function("hold") { what: String -> Hand.play(context, what) }

    Function("chime") { name: String, loud: Double -> Chimes.play(context.applicationContext, name, loud.toFloat().coerceIn(0f, 1f)) }

    // The film has the whole screen: the bar with "back" and "home" goes, and a swipe from the edge brings it for a moment.
    AsyncFunction("alone") { on: Boolean ->
      val window = appContext.throwingActivity.window
      WindowCompat.getInsetsController(window, window.decorView).run {
        systemBarsBehavior = if (on) WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE else WindowInsetsControllerCompat.BEHAVIOR_DEFAULT
        if (on) hide(WindowInsetsCompat.Type.navigationBars()) else show(WindowInsetsCompat.Type.navigationBars())
      }
    }.runOnQueue(Queues.MAIN)

    // The held icon, "share", reminders and the widget.
    Function("showOutside") { what: String -> Outside.show(context.applicationContext, what) }
    Function("mayNotify") { NotificationManagerCompat.from(context).areNotificationsEnabled() }

    // One picture of a camera in the room, for the group photo; null: it is off.
    AsyncFunction("onePicture") { stream: String, promise: Promise ->
      OnePicture.take(context as? ReactContext ?: throw NoPictureException("no context"), stream) { promise.resolve(it) }
    }
    Constant("canKeep") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q }
    AsyncFunction("keepPicture") { tag: Int, name: String, promise: Promise ->
      val picture = drawn(tag)
      val app = context.applicationContext
      Thread {
        try { Picture.toGallery(app, picture, name); promise.resolve(null) }
        catch (e: Exception) { promise.reject(NoPictureException(e.javaClass.simpleName)) }
      }.start()
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("sharePicture") { tag: Int, words: String, promise: Promise ->
      val activity = appContext.throwingActivity
      val picture = drawn(tag)
      // Writing the file takes a moment; the screen must not stand still for it.
      Thread {
        try {
          val file = Picture.keep(activity, picture)
          activity.runOnUiThread {
            try { Picture.share(activity, file, words); promise.resolve(null) } catch (e: RuntimeException) { promise.reject(NoPictureException(e.javaClass.simpleName)) }
          }
        } catch (e: IOException) { promise.reject(NoPictureException(e.javaClass.simpleName)) }
      }.start()
    }.runOnQueue(Queues.MAIN)

    // "Delete my Moviemigo data": the pictures of videos that were looked at, a shared ticket, and what YouTube's page left in
    // this app. The phone's browser has its own store and keeps it.
    AsyncFunction("clearTraces") { promise: Promise ->
      Fresco.getImagePipeline().clearCaches()
      Picture.forget(context.cacheDir)
      if (WebViewFeature.isFeatureSupported(WebViewFeature.DELETE_BROWSING_DATA)) {
        WebStorageCompat.deleteBrowsingData(WebStorage.getInstance()) { promise.resolve(null) }
      } else {
        // An older web view: all but what the page keeps in its service worker.
        WebStorage.getInstance().deleteAllData()
        CookieManager.getInstance().run { removeAllCookies(null); flush() }
        val view = WebView(context)
        view.clearCache(true)
        view.destroy()
        promise.resolve(null)
      }
    }.runOnQueue(Queues.MAIN)
  }
}
