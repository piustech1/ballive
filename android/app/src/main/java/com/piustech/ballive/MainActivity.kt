package com.piustech.ballive

import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.Window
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
  private var layoutGuardRegistered = false

  @Suppress("DEPRECATION")
  private fun isFullscreenMode(): Boolean =
    (window.attributes.flags and WindowManager.LayoutParams.FLAG_FULLSCREEN) != 0

  private fun isDescendantOf(view: View, ancestor: View?): Boolean {
    if (ancestor == null) return false
    var current: Any? = view
    while (current is View) {
      if (current === ancestor) return true
      current = current.parent
    }
    return false
  }

  private fun clearAncestorPadding(contentView: View?, decor: View) {
    decor.setPadding(0, 0, 0, 0)
    var current: Any? = contentView?.parent
    while (current is View && current !== decor) {
      if (current.paddingTop != 0 || current.paddingBottom != 0 || current.paddingLeft != 0 || current.paddingRight != 0) {
        current.setPadding(0, 0, 0, 0)
      }
      current = current.parent
    }
  }

  private fun hasNonZeroAncestorPadding(contentView: View?, decor: View): Boolean {
    if (decor.paddingTop != 0 || decor.paddingBottom != 0) return true
    if (contentView != null && contentView.paddingTop != 0) return true
    var current: Any? = contentView?.parent
    while (current is View && current !== decor) {
      if (current.paddingTop != 0 || current.paddingBottom != 0) return true
      current = current.parent
    }
    return false
  }

  private fun hideAnyNativeActionBar(decor: View) {
    try {
      supportActionBar?.hide()
      actionBar?.hide()
    } catch (_: Exception) {}

    val contentView = findViewById<View>(android.R.id.content)
    val idsToHide = intArrayOf(
      androidx.appcompat.R.id.action_bar_container,
      androidx.appcompat.R.id.action_bar,
      androidx.appcompat.R.id.action_mode_bar,
      resources.getIdentifier("action_bar_container", "id", "android"),
      resources.getIdentifier("action_bar", "id", "android"),
      resources.getIdentifier("action_mode_bar", "id", "android"),
      resources.getIdentifier("title_container", "id", "android"),
    )
    for (id in idsToHide) {
      if (id != 0) {
        decor.findViewById<View>(id)?.let { bar ->
          if (!isDescendantOf(bar, contentView)) {
            if (bar.visibility != View.GONE) {
              bar.visibility = View.GONE
            }
            if (bar.layoutParams != null && bar.layoutParams.height != 0) {
              bar.layoutParams.height = 0
              bar.requestLayout()
            }
          }
        }
      }
    }
  }

  @Suppress("DEPRECATION")
  private fun applyEdgeToEdge() {
    if (isApplyingEdgeToEdge) return
    isApplyingEdgeToEdge = true
    try {
      val decor = window.decorView
      hideAnyNativeActionBar(decor)

      WindowCompat.setDecorFitsSystemWindows(window, false)
      window.clearFlags(
        WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS or
          WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
      )
      window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS)
      window.statusBarColor = Color.TRANSPARENT
      window.navigationBarColor = Color.TRANSPARENT
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        val targetCutoutMode =
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
          } else {
            WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
          }
        val lp = window.attributes
        if (lp.layoutInDisplayCutoutMode != targetCutoutMode) {
          lp.layoutInDisplayCutoutMode = targetCutoutMode
          window.attributes = lp
        }
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        window.isNavigationBarContrastEnforced = false
        window.isStatusBarContrastEnforced = false
      }
      WindowInsetsControllerCompat(window, decor).apply {
        isAppearanceLightStatusBars = false
        isAppearanceLightNavigationBars = false
      }

      // Override React Native StatusBarModule's DecorView listener so top image & bottom nav
      // extend edge-to-edge behind system bars while IME keyboard resize still works cleanly.
      val contentView = findViewById<View>(android.R.id.content)
      clearAncestorPadding(contentView, decor)
      contentView?.setPadding(0, 0, 0, contentView.paddingBottom)
      decor.setOnApplyWindowInsetsListener(null)
      ViewCompat.setOnApplyWindowInsetsListener(decor) { view, windowInsets ->
        hideAnyNativeActionBar(view)
        clearAncestorPadding(contentView, view)
        val imeBottom = windowInsets.getInsets(WindowInsetsCompat.Type.ime()).bottom
        contentView?.setPadding(0, 0, 0, imeBottom)
        windowInsets
      }
      ViewCompat.requestApplyInsets(decor)

      if (!layoutGuardRegistered) {
        layoutGuardRegistered = true
        decor.viewTreeObserver.addOnGlobalLayoutListener(
          ViewTreeObserver.OnGlobalLayoutListener {
            if (!isFullscreenMode() && !isApplyingEdgeToEdge && !edgeToEdgePending) {
              val cv = findViewById<View>(android.R.id.content)
              if (hasNonZeroAncestorPadding(cv, decor)) {
                edgeToEdgePending = true
                decor.post {
                  edgeToEdgePending = false
                  if (!isFullscreenMode()) {
                    applyEdgeToEdge()
                  }
                }
              }
            }
          }
        )
      }
    } finally {
      isApplyingEdgeToEdge = false
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    // Set AppTheme and strip all native title/action bar features BEFORE super.onCreate
    setTheme(R.style.AppTheme)
    try {
      supportRequestWindowFeature(Window.FEATURE_NO_TITLE)
    } catch (_: Exception) {}
    try {
      requestWindowFeature(Window.FEATURE_NO_TITLE)
    } catch (_: Exception) {}
    super.onCreate(null)
    applyEdgeToEdge()
  }

  override fun onPostCreate(savedInstanceState: Bundle?) {
    super.onPostCreate(savedInstanceState)
    if (!isFullscreenMode()) {
      applyEdgeToEdge()
    }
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

  @Suppress("DEPRECATION")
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
