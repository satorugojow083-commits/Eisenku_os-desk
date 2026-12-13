package com.eisenku.neural.core

import android.content.Context
import android.speech.tts.TextToSpeech
import com.eisenku.neural.core.pure.SafePath
import com.eisenku.neural.data.Db
import com.eisenku.neural.data.MemoryItem
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.OutputStream
import java.util.Locale
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

/**
 * Entorno aislado de proyectos. La IA y el usuario solo pueden tocar archivos dentro de
 * filesDir/projects/<id>/ (rutas validadas, sin "..", sin carpetas ocultas). Cada escritura guarda
 * la versión anterior en .history y queda registrada en el registro de operaciones.
 */
class Sandbox(private val ctx: Context, private val db: Db) {
    companion object { const val MAX_FILE = 512 * 1024; const val MAX_FILES = 200 }

    private val root = File(ctx.filesDir, "projects").apply { mkdirs() }
    fun dir(id: Long) = File(root, id.toString()).apply { mkdirs() }

    private fun resolve(id: Long, rel: String): File? {
        val n = SafePath.normalize(rel) ?: return null
        val base = dir(id).canonicalFile
        val f = File(base, n).canonicalFile
        return if (f.path.startsWith(base.path + File.separator)) f else null
    }

    suspend fun list(id: Long): List<String> = withContext(Dispatchers.IO) {
        val base = dir(id)
        base.walkTopDown().filter { it.isFile && !it.relativeTo(base).path.startsWith(".history") }
            .map { it.relativeTo(base).path.replace('\\', '/') }.sorted().toList()
    }

    suspend fun read(id: Long, rel: String): String? = withContext(Dispatchers.IO) { resolve(id, rel)?.takeIf { it.isFile }?.readText() }

    /** Escribe (o sobrescribe con copia de seguridad). Devuelve false si la ruta o el tamaño no son válidos. */
    suspend fun write(id: Long, rel: String, content: String, actor: String): Boolean = withContext(Dispatchers.IO) {
        val f = resolve(id, rel) ?: return@withContext false
        if (content.length > MAX_FILE) return@withContext false
        if (!f.exists() && dir(id).walkTopDown().count { it.isFile } >= MAX_FILES) return@withContext false
        if (f.exists()) {
            val base = dir(id)
            val snap = File(base, ".history/${System.currentTimeMillis()}__${f.relativeTo(base).path.replace('/', '_')}")
            snap.parentFile?.mkdirs(); f.copyTo(snap, overwrite = true)
        }
        f.parentFile?.mkdirs(); f.writeText(content)
        db.log(actor, "Archivo escrito", "proyecto $id · $rel · ${content.length} caracteres")
        true
    }

    suspend fun delete(id: Long, rel: String): Boolean = withContext(Dispatchers.IO) {
        val f = resolve(id, rel) ?: return@withContext false
        if (!f.isFile) return@withContext false
        val base = dir(id)
        val snap = File(base, ".history/${System.currentTimeMillis()}__${f.relativeTo(base).path.replace('/', '_')}.deleted")
        snap.parentFile?.mkdirs(); f.copyTo(snap, overwrite = true)
        f.delete()
        db.log("usuario", "Archivo eliminado (con copia)", "proyecto $id · $rel")
        true
    }

    fun history(id: Long, rel: String): List<File> {
        val key = rel.replace('/', '_')
        return File(dir(id), ".history").listFiles { f -> f.name.substringAfter("__").removeSuffix(".deleted") == key }?.sortedByDescending { it.name } ?: emptyList()
    }

    suspend fun restore(id: Long, rel: String, snap: File): Boolean = write(id, rel, withContext(Dispatchers.IO) { snap.readText() }, "usuario")

    suspend fun zip(id: Long, out: OutputStream) = withContext(Dispatchers.IO) {
        ZipOutputStream(out).use { z ->
            val base = dir(id)
            base.walkTopDown().filter { it.isFile && !it.relativeTo(base).path.startsWith(".history") }.forEach {
                z.putNextEntry(ZipEntry(it.relativeTo(base).path.replace('\\', '/'))); it.inputStream().use { i -> i.copyTo(z) }; z.closeEntry()
            }
        }
        db.log("usuario", "Copia de seguridad exportada", "proyecto $id")
    }

    suspend fun deleteProject(id: Long) = withContext(Dispatchers.IO) { dir(id).deleteRecursively(); db.log("usuario", "Proyecto eliminado", "id $id") }
}

/** Texto a voz con el motor del sistema (funciona sin Internet si hay voz en español instalada). */
class Speaker(ctx: Context) {
    private var ready = false
    private lateinit var tts: TextToSpeech
    init {
        tts = TextToSpeech(ctx) { st -> if (st == TextToSpeech.SUCCESS) { ready = true; tts.language = Locale("es", "MX") } }
    }
    fun speak(text: String) { if (ready) tts.speak(text.take(3000), TextToSpeech.QUEUE_FLUSH, null, "neural") }
    fun stop() { if (ready) tts.stop() }
}

object MemoryPrompt {
    fun system(base: String, items: List<MemoryItem>, enabled: Boolean): String {
        if (!enabled || items.isEmpty()) return base
        val lines = items.take(20).joinToString("\n") { "- ${it.text}" }.take(1500)
        return "$base\n\nDatos que el usuario te pidió recordar:\n$lines"
    }
}

object Agent {
    const val WEB_SYSTEM = "Eres un ingeniero de software web y de videojuegos HTML5. Escribes código completo, funcional y sin dependencias externas (no hay Internet: nada de CDN). Respondes en español solo con archivos, sin explicaciones."
    const val FORMAT = "Formato OBLIGATORIO de respuesta, repetido por cada archivo:\n=== FILE: ruta/archivo.ext ===\n(contenido completo)\n=== END ===\nUsa index.html como punto de entrada; puedes añadir style.css y app.js."

    fun planPrompt(task: String) = "Tarea: $task\nDivide la tarea en 3 a 6 subtareas numeradas, muy breves. Solo la lista."
    fun buildPrompt(task: String, plan: String) = "Tarea: $task\n\nPlan:\n$plan\n\n$FORMAT"
    fun fixPrompt(files: Map<String, String>, errors: List<String>) =
        "Estos archivos tienen errores al ejecutarse.\n\nERRORES:\n${errors.take(8).joinToString("\n")}\n\nARCHIVOS:\n" +
            files.entries.joinToString("\n") { "=== FILE: ${it.key} ===\n${it.value.take(6000)}\n=== END ===" } +
            "\n\nDevuelve SOLO los archivos corregidos completos.\n$FORMAT"
}

enum class Status(val label: String) { AVAILABLE("Disponible"), NEEDS_MODEL("Requiere modelo"), PLANNED("No implementado") }
data class Capability(val group: String, val name: String, val status: Status, val detail: String)

/** Lista HONESTA de capacidades. Nada aquí se marca "Disponible" si no funciona hoy. */
object Capabilities {
    val all = listOf(
        Capability("Núcleo", "Chat con IA local", Status.NEEDS_MODEL, "Motor llama.cpp integrado. Necesita un modelo GGUF de instrucciones (p. ej. Qwen2.5-1.5B-Instruct Q4_K_M)."),
        Capability("Núcleo", "Biblioteca y búsqueda (RAG léxico)", Status.AVAILABLE, "TXT, Markdown, PDF con texto y código. Búsqueda de texto completo local."),
        Capability("Núcleo", "Memoria persistente", Status.AVAILABLE, "Hechos fijados que se inyectan en el prompt de sistema."),
        Capability("Núcleo", "Historial y evaluación de respuestas", Status.AVAILABLE, "Conversaciones guardadas, 👍/👎 y correcciones."),
        Capability("Núcleo", "Importar paquetes de conocimiento de otras IA", Status.AVAILABLE, "Archivos .zip/.jsonl (hasta millones de elementos, en streaming) con documentos, recuerdos y ejemplos Q&A. Entran a biblioteca, memoria y ejemplos; no cambian los pesos."),
        Capability("Núcleo", "Exportar datasets (JSONL)", Status.AVAILABLE, "Formato chat y Alpaca para fine-tuning externo."),
        Capability("Núcleo", "Calculadora exacta", Status.AVAILABLE, "Evaluador matemático seguro, sin IA."),
        Capability("Núcleo", "Voz de salida (TTS)", Status.AVAILABLE, "Motor de voz del sistema; funciona sin Internet si la voz está instalada."),
        Capability("Desarrollo", "Laboratorio web y videojuegos HTML5", Status.AVAILABLE, "Editor, versiones, vista previa aislada y consola. Generar código requiere modelo."),
        Capability("Desarrollo", "Agente: planificar, generar, corregir", Status.NEEDS_MODEL, "Plan → archivos → vista previa → corrección con errores de consola. Mejor con Qwen2.5-Coder."),
        Capability("Desarrollo", "Programación en otros lenguajes", Status.NEEDS_MODEL, "Genera y edita código; no lo ejecuta (solo web se ejecuta en el sandbox)."),
        Capability("Ciencia", "Matemáticas, física, química, investigación", Status.NEEDS_MODEL, "Razonamiento del modelo + calculadora exacta + tu biblioteca."),
        Capability("Ciencia", "Resumen y análisis de documentos", Status.NEEDS_MODEL, "Búsqueda disponible; el resumen lo hace el modelo."),
        Capability("Ciencia", "Análisis de datos (CSV)", Status.PLANNED, "Módulo pendiente. Interfaz de herramienta lista en core/Tools."),
        Capability("Multimedia", "Reconocimiento de voz offline", Status.PLANNED, "Requiere whisper.cpp (modelo ggml ~75–150 MB) integrado vía JNI."),
        Capability("Multimedia", "Generación de imágenes", Status.PLANNED, "Requiere un motor de difusión (p. ej. stable-diffusion.cpp con SD 1.5 cuantizado) y ≥6 GB libres."),
        Capability("Multimedia", "Edición de imágenes", Status.PLANNED, "Requiere modelo de segmentación/difusión local."),
        Capability("Multimedia", "Audio y vídeo (proceso/edición)", Status.PLANNED, "Requiere FFmpeg nativo; en una fase posterior."),
        Capability("Multimedia", "Importar DOCX, imágenes, audio, vídeo", Status.PLANNED, "El sistema de importadores ya acepta nuevos formatos sin reconstruir la app."),
        Capability("Entrenamiento", "Fine-tuning LoRA", Status.PLANNED, "No se entrenan pesos en el dispositivo. Exporta el dataset y entrena en PC (≥16 GB RAM) con llama.cpp/axolotl."),
        Capability("Entrenamiento", "Multimodelo y selector", Status.AVAILABLE, "Importa varios GGUF y cambia entre ellos.")
    )
}
