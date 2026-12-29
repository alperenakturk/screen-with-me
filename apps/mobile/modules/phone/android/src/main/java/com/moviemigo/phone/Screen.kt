package com.moviemigo.phone

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.hardware.display.DisplayManager
import android.media.projection.MediaProjectionManager
import android.os.SystemClock
import android.view.Display
import com.facebook.react.bridge.ReactContext
import com.oney.WebRTCModule.DisplayUtils
import com.oney.WebRTCModule.MediaProjectionService
import com.oney.WebRTCModule.ScreenCaptureController
import com.oney.WebRTCModule.WebRTCModule
import com.oney.WebRTCModule.libraryThread
import org.webrtc.CapturerObserver
import org.webrtc.SurfaceTextureHelper
import org.webrtc.VideoCapturer
import org.webrtc.VideoFrame

/**
 * The picture of my screen for the room (card APP42). The library could ask for it by itself, but its picture goes only when
 * something on the screen moves: whoever begins to watch while I look at a photo would see black until I touch it.
 */
internal object Screen {
  const val CODE = 4310

  /** Android's own question, with "one app" or "the entire screen" on newer phones. */
  fun ask(activity: Activity) = activity.startActivityForResult(activity.getSystemService(MediaProjectionManager::class.java).createScreenCaptureIntent(), CODE)

  /** After a yes. Android wants the service to run before the picture begins. `opened` gets the picture's name in the library, or null. */
  fun open(react: ReactContext, activity: Activity, yes: Intent, scale: Float, opened: (String?) -> Unit) {
    MediaProjectionService.launch(activity).whenCompleteAsync({ _, fault ->
      opened(if (fault != null) null else try {
        val size = DisplayUtils.getDisplayMetrics(activity)
        react.getNativeModule(WebRTCModule::class.java)?.createVideoTrack(Shown(activity, size.widthPixels, size.heightPixels, yes, scale))?.id()
      } catch (e: RuntimeException) { null })
    }, libraryThread)
  }
}

private class Shown(context: Context, width: Int, height: Int, yes: Intent, scale: Float) : ScreenCaptureController(context, width, height, yes, scale) {
  override fun createVideoCapturer(): VideoCapturer = Lasting(super.createVideoCapturer())
}

/**
 * What the library's own does not do: the last picture is given once more after each second without a new one, and the picture
 * turns with the phone. (The library asks our page which way the phone is held; that one stands still behind the shown app.)
 */
private class Lasting(private val screen: VideoCapturer) : VideoCapturer by screen {
  private var helper: SurfaceTextureHelper? = null
  /** When the last one came and its own time; 0 = none yet. Only used on the helper's thread. */
  private var came = 0L
  private var stamp = 0L
  @Volatile private var on = false
  private var display: DisplayManager? = null
  /** How it began: its size, and whether the phone was turned to its side then. */
  private var width = 0
  private var height = 0
  private var rate = 0
  private var side = false
  /** The picture lies the other way than in the beginning. */
  private var turned = false
  private fun onSide() = (display?.getDisplay(Display.DEFAULT_DISPLAY)?.rotation ?: 0) % 2 == 1
  private val turns = object : DisplayManager.DisplayListener {
    override fun onDisplayAdded(id: Int) {}
    override fun onDisplayRemoved(id: Int) {}
    // On the library's thread, where the picture is also ended: the two must not wait for each other.
    override fun onDisplayChanged(id: Int) { if (id == Display.DEFAULT_DISPLAY) libraryThread.execute(::fit) }
  }

  private fun fit() {
    val now = onSide() != side
    if (!on || now == turned) return
    turned = now
    if (now) screen.changeCaptureFormat(height, width, rate) else screen.changeCaptureFormat(width, height, rate)
  }

  private val look = object : Runnable {
    override fun run() {
      if (!on) return
      if (came != 0L && SystemClock.elapsedRealtime() - came >= PAUSE) helper?.forceFrame()
      helper?.handler?.postDelayed(this, PAUSE)
    }
  }

  override fun initialize(helper: SurfaceTextureHelper, context: Context, observer: CapturerObserver) {
    this.helper = helper
    display = context.getSystemService(DisplayManager::class.java)
    screen.initialize(helper, context, object : CapturerObserver by observer {
      override fun onFrameCaptured(frame: VideoFrame) {
        came = SystemClock.elapsedRealtime()
        // A repeated one still has its old time, and would be thrown away as late.
        val old = frame.timestampNs <= stamp
        stamp = if (old) System.nanoTime() else frame.timestampNs
        observer.onFrameCaptured(if (old) VideoFrame(frame.buffer, frame.rotation, stamp) else frame)
      }
    })
  }

  override fun startCapture(width: Int, height: Int, rate: Int) {
    this.width = width
    this.height = height
    this.rate = rate
    side = onSide()
    turned = false
    on = true
    screen.startCapture(width, height, rate)
    display?.registerDisplayListener(turns, helper?.handler)
    helper?.handler?.postDelayed(look, PAUSE)
  }

  /** The library's own guess at the size, at every degree. */
  override fun changeCaptureFormat(width: Int, height: Int, rate: Int) = fit()

  override fun stopCapture() {
    on = false
    display?.unregisterDisplayListener(turns)
    helper?.handler?.removeCallbacks(look)
    screen.stopCapture()
  }

  private companion object { const val PAUSE = 1000L }
}
