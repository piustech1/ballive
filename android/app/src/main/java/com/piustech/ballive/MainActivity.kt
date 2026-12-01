package com.piustech.ballive

import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.Window
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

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
