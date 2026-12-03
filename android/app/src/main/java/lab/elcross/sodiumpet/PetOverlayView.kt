package lab.elcross.sodiumpet

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.Gravity
import android.view.MotionEvent
import android.view.ViewConfiguration
import android.webkit.WebView
import android.widget.FrameLayout
import kotlin.math.abs

/**
 * 桌宠悬浮层：只承载 Live2D 页面。
 * 手指在桌宠上滑动 = 移动窗口；按住不动 = 弹出菜单；轻点交给 WebView（摸头）。
 */
@SuppressLint("ViewConstructor")
class PetOverlayView(context: Context, private val service: OverlayService) : FrameLayout(context) {

    private val engineView: WebView = WebView(context)
    private val touchSlop = ViewConfiguration.get(context).scaledTouchSlop
    private val scaleDetector = android.view.ScaleGestureDetector(
        context,
        object : android.view.ScaleGestureDetector.SimpleOnScaleGestureListener() {
            override fun onScale(detector: android.view.ScaleGestureDetector): Boolean {
                service.previewScale(service.currentScale() * detector.scaleFactor)
                return true
            }

            override fun onScaleEnd(detector: android.view.ScaleGestureDetector) {
                service.commitScale()
            }
        }
    )

    private var downRawX = 0f
    private var downRawY = 0f
    private var startX = 0
    private var startY = 0
    private var dragging = false
    private var longPressFired = false

    private val longPress = Runnable {
        if (!dragging) {
            longPressFired = true
            service.showMenu()
        }
    }

    init {
        setBackgroundColor(0x00000000)
        clipChildren = false
        isLongClickable = false

        PetAssets.setupWebView(engineView, context)
        engineView.setBackgroundColor(0x00000000)
        engineView.addJavascriptInterface(PetBridge(context, engineView, "engine"), "AndroidPet")
        engineView.isLongClickable = false
        engineView.setOnLongClickListener { true }
        engineView.setOnCreateContextMenuListener { _, _, _ -> }

        addView(
            engineView,
            LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT).apply {
                gravity = Gravity.BOTTOM
            }
        )
        engineView.loadUrl(PetAssets.urlFor("pet"))
    }

    fun evaluateInEngine(js: String) {
        engineView.post { runCatching { engineView.evaluateJavascript(js, null) } }
    }

    fun engineWebView(): WebView = engineView

    /** 把桌宠画面画成位图，用于「拍照」 */
    fun drawToBitmap(): Bitmap {
        val w = measuredWidth.coerceAtLeast(1)
        val h = measuredHeight.coerceAtLeast(1)
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bmp)
        canvas.drawColor(0x00000000)
        draw(canvas)
        return bmp
    }

    override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
        scaleDetector.onTouchEvent(ev)
        return super.dispatchTouchEvent(ev)
    }

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        if (scaleDetector.isInProgress) {
            removeCallbacks(longPress)
            dragging = false
            return true
        }
        when (ev.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                downRawX = ev.rawX
                downRawY = ev.rawY
                dragging = false
                longPressFired = false
                postDelayed(longPress, ViewConfiguration.getLongPressTimeout().toLong())
            }
            MotionEvent.ACTION_MOVE -> {
                if (longPressFired) return true
                if (!dragging && (abs(ev.rawX - downRawX) > touchSlop || abs(ev.rawY - downRawY) > touchSlop)) {
                    removeCallbacks(longPress)
                    dragging = true
                    val lp = layoutParams as? android.view.WindowManager.LayoutParams
                    if (lp != null) {
                        startX = lp.x
                        startY = lp.y
                    }
                    return true
                }
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> removeCallbacks(longPress)
        }
        return false
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        if (scaleDetector.isInProgress || event.pointerCount > 1) return true
        val lp = layoutParams as? android.view.WindowManager.LayoutParams ?: return true
        when (event.actionMasked) {
            MotionEvent.ACTION_MOVE -> {
                if (dragging) {
                    lp.x = startX + (event.rawX - downRawX).toInt()
                    lp.y = startY + (event.rawY - downRawY).toInt()
                    service.updateOverlayLayout(lp, snap = false)
                }
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                if (dragging) service.updateOverlayLayout(lp, snap = true)
                dragging = false
                longPressFired = false
            }
        }
        return true
    }
}
