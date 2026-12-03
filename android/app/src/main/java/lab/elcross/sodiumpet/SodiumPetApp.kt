package lab.elcross.sodiumpet

import android.app.Application
import java.io.File

class SodiumPetApp : Application() {
    companion object {
        lateinit var instance: SodiumPetApp
            private set
    }

    /** 应用私有数据根目录（对应 Electron 版的 HOME） */
    val petHome: File by lazy {
        File(filesDir, "pet").apply { mkdirs() }
    }

    override fun onCreate() {
        super.onCreate()
        instance = this
        if (BuildConfig.DEBUG) {
            android.webkit.WebView.setWebContentsDebuggingEnabled(true)
        }
    }
}
