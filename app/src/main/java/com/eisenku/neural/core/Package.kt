package com.eisenku.neural.core

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import com.eisenku.neural.core.pure.Chunker
import com.eisenku.neural.core.pure.Text
import com.eisenku.neural.data.Db
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.zip.ZipInputStream

/**
 * Importación MASIVA de paquetes de conocimiento creados por otras IA, sin Internet.
 * Se procesa en streaming (nunca se carga el .zip entero en memoria) y en transacciones por lotes,
 * así que soporta millones de líneas; el límite real es el almacenamiento libre del dispositivo.
 *
 * Formatos: .zip (cualquier cantidad de .jsonl, .json, .md, .txt) o archivo suelto. Cada línea JSON:
 *  {"type":"doc","title":"..","text":".."}   {"type":"memory","kind":"hecho","text":".."}
 *  {"type":"qa","question":"..","answer":"..","correction":".."}
 *  o líneas de dataset: {"instruction","output"} · {"messages":[user,assistant]} · {"question","answer"}
 * Entra como biblioteca, memoria o ejemplos; NO modifica los pesos del modelo. Los duplicados se omiten.
 */
class PackageImporter(private val ctx: Context, private val db: Db) {
    data class Report(var docs: Int = 0, var memories: Int = 0, var qa: Int = 0, var skipped: Int = 0) {
        override fun toString() = "$docs documentos · $memories recuerdos · $qa ejemplos" + if (skipped > 0) " · $skipped omitidos/duplicados" else ""
    }

    suspend fun import(uri: Uri, onProgress: (Int) -> Unit): Result<Report> = withContext(Dispatchers.IO) {
        runCatching {
            var name = "paquete"
            ctx.contentResolver.query(uri, null, null, null, null)?.use { c ->
                if (c.moveToFirst()) c.getColumnIndex(OpenableColumns.DISPLAY_NAME).takeIf { it >= 0 }?.let { name = c.getString(it) }
            }
            val rep = Report(); var count = 0
            fun tick() {
                count++
                if (count % 500 == 0) onProgress(count)
                if (count % 5000 == 0) require(ctx.filesDir.usableSpace > 200_000_000) { "Almacenamiento casi lleno: importación detenida tras $count elementos (lo anterior quedó guardado)." }
            }
            db.bulk { b ->
                fun doc(title: String, text: String) {
                    val chunks = Chunker.chunk(text)
                    if (chunks.isEmpty()) { rep.skipped++; return }
                    b.doc(title.take(120), "Paquete", Text.classify(title, text.take(8000)), chunks); rep.docs++; tick()
                }
                fun line(l: String) {
                    if (!l.startsWith("{")) return
                    val o = runCatching { JSONObject(l) }.getOrNull() ?: run { rep.skipped++; return }
                    when {
                        o.optString("type") == "doc" && o.optString("text").isNotBlank() -> doc(o.optString("title", "Documento"), o.getString("text"))
                        o.optString("type") == "memory" && o.optString("text").isNotBlank() -> { if (b.memory(o.optString("kind", "hecho"), o.getString("text").take(400))) rep.memories++ else rep.skipped++; tick() }
                        o.has("instruction") && o.has("output") -> { if (b.qa(o.getString("instruction"), o.getString("output"), 1, "")) rep.qa++ else rep.skipped++; tick() }
                        o.has("question") && o.has("answer") -> { if (b.qa(o.getString("question"), o.getString("answer"), o.optInt("rating", 1), o.optString("correction", ""))) rep.qa++ else rep.skipped++; tick() }
                        o.has("messages") -> {
                            val m = o.getJSONArray("messages"); var q: String? = null; var added = false
                            for (i in 0 until m.length()) {
                                val msg = m.getJSONObject(i)
                                if (msg.optString("role") == "user") q = msg.optString("content")
                                else if (msg.optString("role") == "assistant" && q != null) { if (b.qa(q, msg.optString("content"), 1, "")) rep.qa++; q = null; added = true }
                            }
                            if (!added) rep.skipped++ else tick()
                        }
                        else -> rep.skipped++
                    }
                }
                fun readText(r: BufferedReader): String { val sb = StringBuilder(); val buf = CharArray(8192); while (sb.length < 50_000_000) { val n = r.read(buf); if (n < 0) break; sb.append(buf, 0, n) }; return sb.toString() }
                fun handle(entry: String, r: BufferedReader) {
                    when {
                        entry.endsWith(".jsonl", true) || entry.endsWith(".json", true) -> while (true) { val l = r.readLine() ?: break; l.trim().takeIf { it.isNotEmpty() }?.let(::line) }
                        entry.endsWith(".md", true) || entry.endsWith(".txt", true) -> doc(entry, readText(r))
                        else -> rep.skipped++
                    }
                }
                val ins = ctx.contentResolver.openInputStream(uri)!!
                if (name.endsWith(".zip", true)) ZipInputStream(ins).use { z ->
                    val r = BufferedReader(InputStreamReader(z, Charsets.UTF_8))   // no se cierra: cerraría el zip
                    while (true) { val e = z.nextEntry ?: break; if (!e.isDirectory) handle(e.name.substringAfterLast('/'), r) }
                } else ins.use { handle(name, BufferedReader(InputStreamReader(it, Charsets.UTF_8))) }
                Unit
            }
            require(rep.docs + rep.memories + rep.qa > 0) { "No se encontró contenido válido (o todo estaba duplicado)." }
            onProgress(count)
            db.addRegistry("paquete", name, rep.toString()); db.log("usuario", "Paquete importado", "$name · $rep")
            rep
        }
    }
}
