package lab.elcross.sodiumpet

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

/** 启动页：检查悬浮窗权限、启动/停止桌宠，外观跟随面板里的主题设置。 */
class MainActivity : AppCompatActivity() {

    private lateinit var root: LinearLayout
    private lateinit var title: TextView
    private lateinit var subtitle: TextView
    private lateinit var status: TextView
    private lateinit var hint: TextView
    private lateinit var startBtn: Button
    private lateinit var stopBtn: Button
    private val secondary = mutableListOf<Button>()
    private lateinit var colors: PetColors

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(24), dp(48), dp(24), dp(24))
            gravity = Gravity.CENTER_HORIZONTAL
        }

        title = TextView(this).apply {
            text = "桌宠控制台"
            textSize = 26f
            gravity = Gravity.CENTER
        }
        subtitle = TextView(this).apply {
            text = "化学元素拟人"
            textSize = 13f
            gravity = Gravity.CENTER
            setPadding(0, dp(6), 0, dp(24))
        }
        status = TextView(this).apply {
            textSize = 13f
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, dp(18))
        }

        root.addView(title)
        root.addView(subtitle)
        root.addView(status)

        startBtn = button("启动桌宠", primary = true) {
            if (!Settings.canDrawOverlays(this)) {
                requestOverlayPermission()
                return@button
            }
            ensureNotifications()
            OverlayService.start(this)
            status.postDelayed({ refreshStatus() }, 400)
        }
        root.addView(startBtn)

        stopBtn = button("停止桌宠") {
            OverlayService.stop(this)
            status.postDelayed({ refreshStatus() }, 300)
        }
        root.addView(stopBtn)

        root.addView(button("打开面板") { UiActivity.start(this, "panel", "panel", "") })
        root.addView(button("聊天") { UiActivity.start(this, "chat", "", "") })
        root.addView(button("资料库") { UiActivity.start(this, "storage", "", "") })

        hint = TextView(this).apply {
            text = "拖动移动，轻点摸头，长按菜单。双指可缩放。\n若桌宠被系统清理，允许后台运行可保持在线。"
            textSize = 11f
            gravity = Gravity.CENTER
            setPadding(0, dp(24), 0, 0)
            setLineSpacing(dp(4).toFloat(), 1f)
        }
        root.addView(hint)

        setContentView(root)
        colors = PetUiTheme.resolve(this)
        applyTheme()
    }

    override fun onResume() {
        super.onResume()
        applyTheme()
        refreshStatus()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        recreate()
    }

    private fun applyTheme() {
        colors = PetUiTheme.resolve(this)
        root.setBackgroundColor(colors.bg)
        title.setTextColor(if (colors.night) colors.accent else colors.onSurface)
        subtitle.setTextColor(colors.onVariant)
        status.setTextColor(colors.onSurface)
        hint.setTextColor(colors.onVariant)

        paintButton(startBtn, primary = true)
        paintButton(stopBtn, primary = false)
        secondary.forEach { paintButton(it, primary = false) }
    }

    private fun paintButton(btn: Button, primary: Boolean) {
        btn.setTextColor(if (primary) colors.onAccent else colors.onSurface)
        btn.background = GradientDrawable().apply {
            cornerRadius = dp(14).toFloat()
            setColor(if (primary) this@MainActivity.colors.accent else this@MainActivity.colors.surface2)
            if (!primary) setStroke(dp(1), this@MainActivity.colors.outline)
        }
    }

    private fun refreshStatus() {
        val granted = Settings.canDrawOverlays(this)
        status.text = if (granted) "悬浮窗权限已授权" else "悬浮窗权限未授权，点「启动桌宠」去开启"
    }

    private fun button(label: String, primary: Boolean = false, onClick: () -> Unit): Button {
        val btn = Button(this).apply {
            text = label
            textSize = 15f
            isAllCaps = false
            setOnClickListener { onClick() }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(48)
            ).apply { bottomMargin = dp(10) }
        }
        if (!primary) secondary.add(btn)
        return btn
    }

    private fun requestOverlayPermission() {
        runCatching {
            startActivity(
                Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:$packageName")
                )
            )
        }
    }

    private fun ensureNotifications() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 42)
        }
    }
}
