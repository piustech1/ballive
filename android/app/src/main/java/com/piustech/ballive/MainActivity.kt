package com.piustech.ballive

import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

import expo.modules.ReactActivityDelegateWrapper

class MainActivity : ReactActivity() {
  private var isApplyingEdgeToEdge = false
  private var edgeToEdgePending = false

  private fun isFullscreenMode(): Boolean =
    (window.attributes.flags and WindowManager.LayoutParams.FLAG_FULLSCREEN) != 0

  private fun applyEdgeToEdge() {
    if (isApplyingEdgeToEdge) return
    isApplyingEdgeToEdge = true
    try {
      WindowCompat.setDecorFitsSystemWindows(window, false)
      window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS)
      window.statusBarColor = Color.TRANSPARENT
      window.navigationBarColor = Color.TRANSPARENT
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        val lp = window.attributes
        if (lp.layoutInDisplayCutoutMode != WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES) {
          lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
          window.attributes = lp
        }
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        window.isNavigationBarContrastEnforced = false
        window.isStatusBarContrastEnforced = false
      }
      WindowInsetsControllerCompat(window, window.decorView).apply {
        isAppearanceLightStatusBars = false
        isAppearanceLightNavigationBars = false
      }

      // Override React Native StatusBarModule's DecorView listener so bottom nav extends
      // flush to the physical bottom edge while IME keyboard resize still works cleanly.
      val decor = window.decorView
      val contentView = findViewById<View>(android.R.id.content)
      decor.setOnApplyWindowInsetsListener(null)
      ViewCompat.setOnApplyWindowInsetsListener(decor) { view, windowInsets ->
        view.setPadding(0, 0, 0, 0)
        val imeBottom = windowInsets.getInsets(WindowInsetsCompat.Type.ime()).bottom
        contentView?.setPadding(0, 0, 0, imeBottom)
        windowInsets
      }
      ViewCompat.requestApplyInsets(decor)
    } finally {
      isApplyingEdgeToEdge = false
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    // Set the theme to AppTheme BEFORE onCreate to support
    // coloring the background, status bar, and navigation bar.
    setTheme(R.style.AppTheme)
    super.onCreate(null)
    applyEdgeToEdge()
  }

  override fun onResume() {
    super.onResume()
    if (!isFullscreenMode()) {
      applyEdgeToEdge()
    }
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus && !isFullscreenMode()) {
      applyEdgeToEdge()
    }
  }

  override fun onWindowAttributesChanged(params: WindowManager.LayoutParams?) {
    super.onWindowAttributesChanged(params)
    val fullscreen = ((params?.flags ?: 0) and WindowManager.LayoutParams.FLAG_FULLSCREEN) != 0
    if (!fullscreen && !isApplyingEdgeToEdge && !edgeToEdgePending) {
      edgeToEdgePending = true
      window?.decorView?.post {
        edgeToEdgePending = false
        if (!isFullscreenMode()) {
          applyEdgeToEdge()
        }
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
