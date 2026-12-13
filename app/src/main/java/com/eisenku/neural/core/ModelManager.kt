package com.eisenku.neural.core

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import com.arm.aichat.InferenceEngine
import com.arm.aichat.gguf.GgufMetadataReader
import com.arm.aichat.isModelLoaded
import com.arm.aichat.isUninterruptible
import com.eisenku.neural.data.Db
import com.eisenku.neural.data.ModelEntry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.withContext
import java.io.File

/** Administrador de modelos GGUF: importar, validar, cargar y descargar. Los modelos viven fuera del APK. */
class ModelManager(private val ctx: Context, private val db: Db, val engine: InferenceEngine) {
    private val dir = File(ctx.filesDir, "models").apply { mkdirs() }
    private val _loaded = MutableStateFlow<ModelEntry?>(null)
    val loaded: StateFlow<ModelEntry?> = _loaded

    val busy get() = engine.state.value.isUninterruptible
    val ready get() = engine.state.value.isModelLoaded

    suspend fun import(uri: Uri, onProgress: (Float) -> Unit): Result<ModelEntry> = withContext(Dispatchers.IO) {
        runCatching {
            var name = "modelo.gguf"; var size = -1L
            ctx.contentResolver.query(uri, null, null, null, null)?.use { c ->
                if (c.moveToFirst()) {
                    c.getColumnIndex(OpenableColumns.DISPLAY_NAME).takeIf { it >= 0 }?.let { name = c.getString(it) }
                    c.getColumnIndex(OpenableColumns.SIZE).takeIf { it >= 0 }?.let { size = c.getLong(it) }
                }
            }
            val safe = name.replace(Regex("[^\\p{L}\\p{N}._-]"), "_")
            require(safe.endsWith(".gguf", true)) { "El archivo debe ser .gguf" }
            val free = ctx.filesDir.usableSpace
            require(size < 0 || size + 300_000_000 < free) { "Espacio insuficiente: necesitas ${Device.gb(size)} libres." }
            val out = File(dir, safe)
            ctx.contentResolver.openInputStream(uri)!!.use { ins ->
                out.outputStream().use { os ->
                    val buf = ByteArray(1 shl 20); var done = 0L
                    while (true) {
                        val n = ins.read(buf); if (n < 0) break
                        os.write(buf, 0, n); done += n
                        if (size > 0) onProgress(done.toFloat() / size)
                    }
                }
            }
            val reader = GgufMetadataReader.create()
            if (!reader.ensureSourceFileFormat(out)) { out.delete(); error("No es un archivo GGUF válido.") }
            val md = out.inputStream().use { reader.readStructuredMetadata(it) }
            val quant = Regex("(IQ\\d_\\w+|Q\\d_[A-Z0-9_]+|Q\\d|BF16|F16|F32)", RegexOption.IGNORE_CASE).find(safe)?.value?.uppercase() ?: "?"
            val entry = ModelEntry(
                0, md.basic.name ?: safe.removeSuffix(".gguf"), out.absolutePath, out.length(),
                md.architecture?.architecture ?: "?", md.basic.sizeLabel ?: "?", md.dimensions?.contextLength ?: 0, quant, 0
            )
            val id = db.addModel(entry)
            db.log("usuario", "Modelo importado", "${entry.name} (${Device.gb(entry.sizeBytes)}, $quant)")
            db.addRegistry("modelo", entry.name, "Importado $safe · $quant · ${Device.gb(entry.sizeBytes)}")
            entry.copy(id = id)
        }
    }

    suspend fun load(m: ModelEntry, systemPrompt: String): Result<Unit> = runCatching {
        if (engine.state.value.isModelLoaded) engine.cleanUp()
        engine.loadModel(m.path)
        engine.setSystemPrompt(systemPrompt)   // debe ir justo después de cargar
        _loaded.value = m
        db.log("sistema", "Modelo cargado", m.name)
    }

    /** Reinicia el contexto (conversación limpia) recargando el modelo con un nuevo prompt de sistema. */
    suspend fun fresh(systemPrompt: String): Result<Unit> {
        val m = _loaded.value ?: return Result.failure(IllegalStateException("No hay modelo cargado"))
        return load(m, systemPrompt)
    }

    fun unload() {
        if (engine.state.value.isModelLoaded) engine.cleanUp()
        _loaded.value = null
    }

    suspend fun delete(m: ModelEntry) {
        if (_loaded.value?.id == m.id) unload()
        withContext(Dispatchers.IO) { File(m.path).delete() }
        db.deleteModel(m.id)
        db.log("usuario", "Modelo eliminado", m.name)
    }

    fun generate(prompt: String, maxTokens: Int): Flow<String> = engine.sendUserPrompt(prompt, maxTokens)

    suspend fun bench(): String = engine.bench(pp = 256, tg = 64, pl = 1, nr = 1)
}
