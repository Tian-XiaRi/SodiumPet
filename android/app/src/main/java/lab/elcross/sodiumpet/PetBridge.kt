package lab.elcross.sodiumpet

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Toast
import androidx.core.content.FileProvider
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/** 注入到每个 WebView 的 window.AndroidPet。mode 区分引擎视图和普通界面视图。 */
class PetBridge(
    private val context: Context,
    private val view: WebView,
    private val mode: String
) {
    private val main = Handler(Looper.getMainLooper())

    private fun home(): File = PetAssets.home(context)

    private fun resolve(rel: String): File? {
        val clean = rel.trim()
        if (clean.isEmpty()) return home()
        if (clean.contains("..") || clean.startsWith("/") || clean.startsWith("\\")) return null
        val f = File(home(), clean)
        return if (f.canonicalPath.startsWith(home().canonicalPath)) f else null
    }

    @JavascriptInterface
    fun getMode(): String = mode

    @JavascriptInterface
    fun register() {
        if (mode == "engine") PetRuntime.attachEngine(view) else PetRuntime.attachUi(view)
    }

    @JavascriptInterface
    fun request(id: String, channel: String, argsJson: String) {
        PetRuntime.relay(view, id, channel, argsJson)
    }

    @JavascriptInterface
    fun engineReply(id: String, resultJson: String) {
        PetRuntime.engineReply(id, resultJson)
    }

    @JavascriptInterface
    fun emit(type: String, payloadJson: String) {
        PetRuntime.broadcast(type, payloadJson)
    }

    @JavascriptInterface
    fun fsList(relDir: String): String {
        val dir = resolve(relDir) ?: return "[]"
        val arr = JSONArray()
        val files = dir.listFiles() ?: return "[]"
        for (f in files.sortedBy { it.name }) {
            if (f.name.startsWith(".")) continue
            arr.put(
                JSONObject().apply {
                    put("name", f.name)
                    put("size", if (f.isFile) f.length() else 0)
                    put("isDir", f.isDirectory)
                }
            )
        }
        return arr.toString()
    }

    @JavascriptInterface
    fun fsRead(relFile: String, maxChars: Int): String {
        val f = resolve(relFile) ?: return ""
        if (!f.isFile) return ""
        return runCatching {
            f.readText(Charsets.UTF_8).take(maxChars.coerceIn(1, 2_000_000))
        }.getOrDefault("")
    }

    @JavascriptInterface
    fun fsWriteText(relFile: String, text: String): Boolean {
        val f = resolve(relFile) ?: return false
        return runCatching {
            f.parentFile?.mkdirs()
            f.writeText(text, Charsets.UTF_8)
            true
        }.getOrDefault(false)
    }

    @JavascriptInterface
    fun fsDelete(relFile: String): Boolean {
        val f = resolve(relFile) ?: return false
        return runCatching { f.delete() }.getOrDefault(false)
    }

    @JavascriptInterface
    fun fsStat(relFile: String): String {
        val f = resolve(relFile) ?: return "{}"
        return JSONObject().apply {
            put("exists", f.exists())
            put("isDir", f.isDirectory)
            put("size", if (f.isFile) f.length() else 0)
        }.toString()
    }

    @JavascriptInterface
    fun pick(id: String, kind: String, mime: String) {
        PetRuntime.pendingPick = id
        PickerActivity.start(context, kind, mime)
    }

    @JavascriptInterface
    fun capturePet(id: String) {
        PetRuntime.service?.capturePet(id) ?: PetRuntime.pickResult(id, JSONObject().put("file", "").toString())
    }

    @JavascriptInterface
    fun httpStream(id: String, url: String, headersJson: String, body: String) {
        HttpBridge(id, url, headersJson, body).start()
    }

    @JavascriptInterface
    fun httpAbort(id: String) {
        PetRuntime.abortHttp(id)
    }

    @JavascriptInterface
    fun openPath(kind: String, rel: String) {
        val f = resolve("$kind/$rel") ?: return
        if (!f.isFile) return
        main.post {
            runCatching {
                val uri = FileProvider.getUriForFile(context, "${context.packageName}.files", f)
                val mime = PetAssets.mimeOf(f.name)
                val intent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(uri, mime)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
            }.onFailure { toast("没有能打开它的应用") }
        }
    }

    @JavascriptInterface
    fun openDir(kind: String) {
        openActivity("storage", "", "")
    }

    @JavascriptInterface
    fun openActivity(view: String, tab: String, arg: String) {
        UiActivity.start(context, view, tab, arg)
    }

    @JavascriptInterface
    fun finish() {
        main.post { (context as? Activity)?.finish() }
    }

    @JavascriptInterface
    fun toast(msg: String) {
        main.post { Toast.makeText(context, msg, Toast.LENGTH_SHORT).show() }
    }

    @JavascriptInterface
    fun restart() {
        main.post {
            PetRuntime.service?.restartSelf()
            PetRuntime.broadcast("toast", JSONObject.quote("已重启"))
        }
    }

    @JavascriptInterface
    fun quit() {
        PetRuntime.service?.quitApp() ?: main.post { (context as? Activity)?.finish() }
    }

    @JavascriptInterface
    fun showMenu() {
        main.post { PetRuntime.service?.showMenu() }
    }

    @JavascriptInterface
    fun resizeOverlay(widthDp: Int, heightDp: Int) {
        main.post { PetRuntime.service?.resizeOverlay(widthDp, heightDp) }
    }

    @JavascriptInterface
    fun getDataHome(): String = home().absolutePath
}
