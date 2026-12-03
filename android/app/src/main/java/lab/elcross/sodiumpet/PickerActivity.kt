package lab.elcross.sodiumpet

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.OpenableColumns
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.zip.ZipInputStream

/**
 * 透明的文件选择中转 Activity：选完立即把文件复制进应用私有目录，
 * 然后把结果回传给引擎 WebView（window.__androidPickResult）。
 */
class PickerActivity : AppCompatActivity() {

    private var kind = "files"
    private var reported = false

    private val launcher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode != Activity.RESULT_OK) {
            finishPick(JSONArray())
            return@registerForActivityResult
        }
        val data = result.data
        val uris = mutableListOf<Uri>()
        if (kind == "skin") {
            data?.data?.let { uris.add(it) }
        } else {
            data?.clipData?.let { clip ->
                for (i in 0 until clip.itemCount) uris.add(clip.getItemAt(i).uri)
            }
            if (uris.isEmpty()) data?.data?.let { uris.add(it) }
        }
        val out = JSONArray()
        for (uri in uris) {
            val info = copyIn(uri)
            if (info != null) out.put(info)
        }
        finishPick(out)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (savedInstanceState != null) return
        kind = intent.getStringExtra(EXTRA_KIND) ?: "files"
        val mime = intent.getStringExtra(EXTRA_MIME) ?: when (kind) {
            "photos" -> "image/*"
            "skin" -> "application/zip"
            else -> "*/*"
        }
        val intentPick = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = mime
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, kind != "skin")
        }
        if (kind == "skin") {
            intentPick.putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/zip", "application/octet-stream", "*/*"))
            intentPick.type = "*/*"
        }
        launcher.launch(intentPick)
    }

    private fun displayName(uri: Uri): String {
        var name = "file"
        runCatching {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) {
                    val idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) name = c.getString(idx) ?: name
                }
            }
        }
        return name
    }

    private fun copyIn(uri: Uri): JSONObject? {
        val original = displayName(uri).replace(Regex("[\\\\/:*?\"<>|\\u0000-\\u001f]"), "_")
        val ext = original.substringAfterLast('.', "").lowercase()
        val home = PetAssets.home(this)
        return try {
            when (kind) {
                "photos" -> {
                    val dir = File(home, "photos").apply { mkdirs() }
                    val name = "import-${System.currentTimeMillis()}-${(1000..9999).random()}." + (ext.ifEmpty { "png" })
                    contentResolver.openInputStream(uri).use { input ->
                        File(dir, name).outputStream().use { output -> input!!.copyTo(output) }
                    }
                    JSONObject().put("name", name).put("original", original)
                }
                "skin" -> {
                    val id = original.substringBeforeLast('.').let { safeId(it) }
                    val dir = File(home, "skins/$id").apply { mkdirs() }
                    contentResolver.openInputStream(uri).use { input ->
                        unzip(input!!, dir)
                    }
                    ensureSkinJson(id, dir)
                    JSONObject().put("name", id)
                }
                else -> {
                    val dir = File(home, "files").apply { mkdirs() }
                    var name = original
                    if (File(dir, name).exists()) name = "${System.currentTimeMillis()}-$original"
                    contentResolver.openInputStream(uri).use { input ->
                        File(dir, name).outputStream().use { output -> input!!.copyTo(output) }
                    }
                    JSONObject().put("name", name).put("original", original)
                }
            }
        } catch (err: Exception) {
            null
        }
    }

    private fun ensureSkinJson(id: String, dir: File) {
        if (File(dir, "skin.json").exists()) return
        val model = dir.walkTopDown().firstOrNull { it.isFile && it.name.endsWith(".model3.json") } ?: return
        val entry = model.relativeTo(dir).path.replace('\\', '/')
        val skin = JSONObject().apply {
            put("id", id)
            put("name", id)
            put("version", "1.0.0")
            put("flavor", "normal")
            put("avatar", JSONObject().apply {
                put("type", "live2d")
                put("entry", entry)
                put("scale", 0.4)
            })
            put("motions", JSONObject())
            put("expressions", JSONObject())
        }
        File(dir, "skin.json").writeText(skin.toString(2), Charsets.UTF_8)
    }

    private fun unzip(input: java.io.InputStream, dir: File) {
        val root = dir.canonicalPath
        ZipInputStream(input.buffered()).use { zip ->
            while (true) {
                val entry = zip.nextEntry ?: break
                val target = File(dir, entry.name)
                if (!target.canonicalPath.startsWith(root)) {
                    zip.closeEntry()
                    continue
                }
                if (entry.isDirectory) {
                    target.mkdirs()
                } else {
                    target.parentFile?.mkdirs()
                    target.outputStream().use { zip.copyTo(it) }
                }
                zip.closeEntry()
            }
        }
    }

    private fun safeId(name: String): String {
        val cleaned = name.lowercase().replace(Regex("[^a-z0-9\\u4e00-\\u9fa5_-]+"), "-").trim('-')
        return cleaned.ifEmpty { "skin-" + System.currentTimeMillis() }
    }

    private fun finishPick(arr: JSONArray) {
        if (reported) return
        reported = true
        val id = PetRuntime.pendingPick
        PetRuntime.pendingPick = null
        if (id != null) PetRuntime.pickResult(id, arr.toString())
        finish()
        overridePendingTransition(0, 0)
    }

    companion object {
        private const val EXTRA_KIND = "kind"
        private const val EXTRA_MIME = "mime"

        fun start(context: Context, kind: String, mime: String) {
            val intent = Intent(context, PickerActivity::class.java).apply {
                putExtra(EXTRA_KIND, kind)
                putExtra(EXTRA_MIME, mime)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        }
    }
}
