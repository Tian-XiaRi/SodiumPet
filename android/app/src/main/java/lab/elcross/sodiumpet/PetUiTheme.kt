package lab.elcross.sodiumpet

import android.content.Context
import android.content.res.Configuration

/** 与渲染层 theme-m3.css 对齐的原生配色，供启动页与悬浮菜单使用。 */
data class PetColors(
    val night: Boolean,
    val bg: Int,
    val surface: Int,
    val surface2: Int,
    val onSurface: Int,
    val onVariant: Int,
    val outline: Int,
    val accent: Int,
    val onAccent: Int
)

object PetUiTheme {

    fun resolve(context: Context): PetColors {
        val prefs = context.getSharedPreferences("overlay", Context.MODE_PRIVATE)
        val palette = prefs.getString("palette", "sky") ?: "sky"
        val mode = prefs.getString("themeMode", "auto") ?: "auto"
        val systemNight =
            (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
                Configuration.UI_MODE_NIGHT_YES
        val night = when (mode) {
            "day" -> false
            "night" -> true
            else -> systemNight
        }
        return when (palette) {
            "white" -> if (night) PetColors(
                true,
                0xFF12151B.toInt(), 0xFF1A1F27.toInt(), 0xFF232A35.toInt(),
                0xFFEEF2FA.toInt(), 0xFF9AA7BD.toInt(), 0xFF333C4B.toInt(),
                0xFF3B6EF6.toInt(), 0xFF0B1220.toInt()
            ) else PetColors(
                false,
                0xFFF5F7FB.toInt(), 0xFFFFFFFF.toInt(), 0xFFEEF2F9.toInt(),
                0xFF1B2434.toInt(), 0xFF5A6678.toInt(), 0xFFD3DBE8.toInt(),
                0xFF3B6EF6.toInt(), 0xFFFFFFFF.toInt()
            )
            "black" -> if (night) PetColors(
                true,
                0xFF0D1017.toInt(), 0xFF151B26.toInt(), 0xFF1C2433.toInt(),
                0xFFE8EDF7.toInt(), 0xFF8B96AB.toInt(), 0xFF2A3446.toInt(),
                0xFFFFD54A.toInt(), 0xFF16181D.toInt()
            ) else PetColors(
                false,
                0xFFF2F5FA.toInt(), 0xFFFFFFFF.toInt(), 0xFFE9EEF6.toInt(),
                0xFF1B2434.toInt(), 0xFF5A6678.toInt(), 0xFFD7DFEA.toInt(),
                0xFFB98200.toInt(), 0xFFFFFFFF.toInt()
            )
            else -> if (night) PetColors(
                true,
                0xFF081521.toInt(), 0xFF0F2131.toInt(), 0xFF153048.toInt(),
                0xFFE6F3FF.toInt(), 0xFF93B4CF.toInt(), 0xFF22415C.toInt(),
                0xFF38A3FF.toInt(), 0xFF06121E.toInt()
            ) else PetColors(
                false,
                0xFFEAF4FF.toInt(), 0xFFFFFFFF.toInt(), 0xFFDCEEFF.toInt(),
                0xFF0D2436.toInt(), 0xFF4B6A85.toInt(), 0xFFC3DCF2.toInt(),
                0xFF1A7FD4.toInt(), 0xFFFFFFFF.toInt()
            )
        }
    }
}
