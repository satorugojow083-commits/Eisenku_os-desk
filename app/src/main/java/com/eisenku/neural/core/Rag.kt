package com.eisenku.neural.core

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import com.eisenku.neural.core.pure.Chunker
import com.eisenku.neural.core.pure.Text
import com.eisenku.neural.data.Db
import com.tom_roush.pdfbox.io.MemoryUsageSetting
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.text.PDFTextStripper
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.min

/** Recuperación por palabras (FTS4 + reordenamiento). Es búsqueda léxica local, no embeddings. */
class Rag(private val db: Db) {
    suspend fun retrieve(query: String, topK: Int): List<Text.Scored> {
        val m = Text.matchQuery(query)
        if (m.isBlank()) return emptyList()
        val hits = db.search(m, topK * 8)
        return Text.rank(hits.map { Triple(it.docId.toString(), it.docTitle, it.text) }, query, topK)
    }

    fun contextBlock(hits: List<Text.Scored>): String = hits.mapIndexed { i, h -> "[${i + 1}] (${h.title}) ${h.text.take(700)}" }.joinToString("\n\n")
}

/** Un importador por formato. Para añadir DOCX, imágenes (OCR), audio… basta una clase nueva en [Importers.all]. */
interface DocImporter {
    val label: String
    fun accepts(name: String, mime: String?): Boolean
    suspend fun extract(ctx: Context, uri: Uri, onProgress: (Float) -> Unit): String
}

object TextImporter : DocImporter {
    override val label = "TXT / Markdown / código"
    private val EXT = setOf("txt", "md", "markdown", "csv", "log", "kt", "java", "py", "js", "ts", "html", "css", "c", "cpp", "h", "cs", "go", "rs", "json", "xml", "sh", "sql", "gd", "lua", "yaml", "yml")
    override fun accepts(name: String, mime: String?) = name.substringAfterLast('.', "").lowercase() in EXT || mime?.startsWith("text/") == true
    override suspend fun extract(ctx: Context, uri: Uri, onProgress: (Float) -> Unit): String = withContext(Dispatchers.IO) {
        ctx.contentResolver.openInputStream(uri)!!.bufferedReader().use { r ->
            val sb = StringBuilder(); val buf = CharArray(8192)
            while (true) { val n = r.read(buf); if (n < 0) break; sb.append(buf, 0, n); require(sb.length < 20_000_000) { "Archivo demasiado grande (máx. 20 M caracteres)" } }
            sb.toString()
        }
    }
}

object PdfImporter : DocImporter {
    override val label = "PDF (con texto)"
    override fun accepts(name: String, mime: String?) = name.endsWith(".pdf", true) || mime == "application/pdf"
    override suspend fun extract(ctx: Context, uri: Uri, onProgress: (Float) -> Unit): String = withContext(Dispatchers.IO) {
        ctx.contentResolver.openInputStream(uri)!!.use { ins ->
            PDDocument.load(ins, MemoryUsageSetting.setupTempFileOnly()).use { doc ->
                val n = doc.numberOfPages
                val st = PDFTextStripper(); val sb = StringBuilder(); var p = 1
                while (p <= n) {
                    st.startPage = p; st.endPage = min(n, p + 4)
                    sb.append(st.getText(doc)).append("\n\n")
                    p += 5; onProgress(min(1f, p.toFloat() / n))
                }
                require(sb.isNotBlank()) { "El PDF no tiene texto seleccionable (probablemente escaneado). OCR todavía no está implementado." }
                sb.toString()
            }
        }
    }
}

object Importers { val all: List<DocImporter> = listOf(PdfImporter, TextImporter) }

class KnowledgeService(private val ctx: Context, private val db: Db) {
    data class Imported(val title: String, val category: String, val chunks: Int, val version: Int)

    suspend fun importUri(uri: Uri, onProgress: (Float) -> Unit = {}): Result<Imported> = runCatching {
        var name = "documento"
        ctx.contentResolver.query(uri, null, null, null, null)?.use { c ->
            if (c.moveToFirst()) c.getColumnIndex(OpenableColumns.DISPLAY_NAME).takeIf { it >= 0 }?.let { name = c.getString(it) }
        }
        val imp = Importers.all.firstOrNull { it.accepts(name, ctx.contentResolver.getType(uri)) }
            ?: error("Formato no soportado todavía: $name. Soportados: ${Importers.all.joinToString { it.label }}")
        val text = imp.extract(ctx, uri, onProgress)
        val chunks = withContext(Dispatchers.Default) { Chunker.chunk(text) }
        require(chunks.isNotEmpty()) { "El archivo está vacío." }
        addText(name, imp.label, text.take(8000), chunks)
    }

    suspend fun addNote(title: String, text: String): Result<Imported> = runCatching {
        val chunks = Chunker.chunk(text); require(chunks.isNotEmpty()) { "Texto vacío" }
        addText(title, "Nota", text.take(8000), chunks)
    }

    private suspend fun addText(title: String, type: String, sample: String, chunks: List<String>): Imported {
        val cat = Text.classify(title, sample)
        val id = db.addDocument(title, type, cat, chunks)
        val ver = db.docVersion(id)
        db.log("usuario", "Documento indexado", "$title · $cat · ${chunks.size} fragmentos · v$ver")
        db.addRegistry("conocimiento", title, "v$ver · $cat · ${chunks.size} fragmentos")
        return Imported(title, cat, chunks.size, ver)
    }
}
