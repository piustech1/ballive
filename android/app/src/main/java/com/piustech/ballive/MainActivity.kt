package com.piustech.ballive

import android.os.Build
import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.view.Window
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.github.kevinejohn.keyevent.KeyEventModule

import expo.modules.ReactActivityDelegateWrapper

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // Switch from splash theme to AppTheme and strip any framework/AppCompat title bar BEFORE super.onCreate
    setTheme(R.style.AppTheme)
    try {
      supportRequestWindowFeature(Window.FEATURE_NO_TITLE)
    } catch (_: Exception) {}
    try {
      requestWindowFeature(Window.FEATURE_NO_TITLE)
    } catch (_: Exception) {}
    super.onCreate(null)

    // Configure true edge-to-edge window state ONCE cleanly
    EdgeToEdgeHelper.applyPortraitEdgeToEdge(this)

    // Handle soft keyboard (IME) bottom inset on android.R.id.content without modifying DecorView rootWindowInsets
    val contentView = findViewById<View>(android.R.id.content)
    contentView?.let { cv ->
      ViewCompat.setOnApplyWindowInsetsListener(cv) { view, windowInsets ->
        val imeBottom = windowInsets.getInsets(WindowInsetsCompat.Type.ime()).bottom
        if (view.paddingLeft != 0 || view.paddingTop != 0 || view.paddingRight != 0 || view.paddingBottom != imeBottom) {
          view.setPadding(0, 0, 0, imeBottom)
        }
        windowInsets
      }
    }
  }

  /**
   * Bridges hardware D-pad/remote key events to JS (react-native-keyevent) and — critically —
   * stops them there instead of also letting Android's own native focus search run.
   *
   * Core React Native's Android view layer only supports claiming focus (hasTVPreferredFocus,
   * nextFocus*); it never reports native focus changes back to JS, so TV components can't
   * visually react to D-pad movement on their own. The TV screens solve that with their own
   * JS-owned virtual focus system fed by this bridge. But earlier testing found that simply
   * ALSO letting super.dispatchKeyEvent() run (the normal path) left native Android focus search
   * active as a second, completely independent system: it moves to its own, unpredictable view,
   * and because DPAD_CENTER on a natively-focused Pressable triggers THAT view's onPress via
   * Android's own key-to-click translation, pressing select could silently fire two different
   * actions at once — explaining the perceived lag, the occasional wrong-card selection, and
   * the nav bar being reachable only "sometimes". Consuming these keys here (returning true,
   * never calling super) makes the JS virtual focus system the sole actor; a real touch/
   * pointer-mode click still reaches onPress normally, since that never goes through focus.
   *
   * Auto-repeat (holding a direction down) is also filtered here: Android resends the same
   * keycode every ~40-100ms while held, and forwarding all of those made a single physical
   * press look like it "jumped" several elements. Only the initial press of each key (
   * repeatCount == 0) is forwarded; the key must be released and pressed again for the next move.
   */
  private val handledKeycodes = setOf(
    KeyEvent.KEYCODE_DPAD_UP,
    KeyEvent.KEYCODE_DPAD_DOWN,
    KeyEvent.KEYCODE_DPAD_LEFT,
    KeyEvent.KEYCODE_DPAD_RIGHT,
    KeyEvent.KEYCODE_DPAD_CENTER,
    KeyEvent.KEYCODE_ENTER,
    KeyEvent.KEYCODE_NUMPAD_ENTER,
    KeyEvent.KEYCODE_BUTTON_A
  )

  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    if (event.keyCode in handledKeycodes) {
      if (event.repeatCount == 0) {
        when (event.action) {
          KeyEvent.ACTION_DOWN -> KeyEventModule.getInstance()?.onKeyDownEvent(event.keyCode, event)
          KeyEvent.ACTION_UP -> KeyEventModule.getInstance()?.onKeyUpEvent(event.keyCode, event)
        }
      }
      return true
    }
    return super.dispatchKeyEvent(event)
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "main"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate {
    return ReactActivityDelegateWrapper(
          this,
          BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
          object : DefaultReactActivityDelegate(
              this,
              mainComponentName,
              fabricEnabled
          ){})
  }

  /**
    * Align the back button behavior with Android S
    * where moving root activities to background instead of finishing activities.
    * @see <a href="https://developer.android.com/reference/android/app/Activity#onBackPressed()">onBackPressed</a>
    */
  override fun invokeDefaultOnBackPressed() {
      if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.R) {
          if (!moveTaskToBack(false)) {
              // For non-root activities, use the default implementation to finish them.
              super.invokeDefaultOnBackPressed()
          }
          return
      }

      // Use the default back button implementation on Android S
      // because it's doing more than [Activity.moveTaskToBack] in fact.
      super.invokeDefaultOnBackPressed()
  }
}
