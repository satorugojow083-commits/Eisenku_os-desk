package com.eisenku.neural.core.pure

import java.text.Normalizer
import kotlin.math.*

/** Lógica pura (sin Android) para poder probarla con JUnit en cualquier JVM. */

object Text {
    private val STOP = setOf(
        "los", "las", "una", "uno", "unos", "unas", "del", "con", "por", "para", "que", "como", "pero", "sus", "esta", "este", "esto", "estos", "estas",
        "era", "eran", "ese", "esa", "les", "nos", "tus", "mis", "otro", "otra", "son", "fue", "han", "hay", "muy", "mas", "ser", "sin", "sobre", "entre", "desde", "cuando", "donde", "quien", "cual", "cuales", "the", "and", "for", "with", "that", "this", "are", "was"
    )
    private val MARKS = Regex("\\p{M}+")
    private val SPLIT = Regex("[^\\p{L}\\p{N}]+")

    /** Minúsculas y sin acentos. */
    fun fold(s: String): String = Normalizer.normalize(s.lowercase(), Normalizer.Form.NFD).replace(MARKS, "")

    fun terms(q: String): List<String> =
        fold(q).split(SPLIT).filter { it.length >= 3 && it !in STOP }.distinct().take(10)

    /** Expresión MATCH de FTS4 con prefijos: "term1* OR term2*". Vacía si no hay términos útiles. */
    fun matchQuery(q: String): String = terms(q).joinToString(" OR ") { "$it*" }

    data class Scored(val title: String, val text: String, val score: Double)

    fun rank(hits: List<Triple<String, String, String>>, query: String, topK: Int): List<Scored> {
        val ts = terms(query)
        if (ts.isEmpty()) return emptyList()
        return hits.distinctBy { it.third }.map { (_, title, text) ->
            val f = fold(text)
            val matched = ts.count { f.contains(it) }
            val occ = ts.sumOf { t -> min(5, Regex(Regex.escape(t)).findAll(f).count()) }
            Scored(title, text, matched * 10.0 + occ - f.length / 4000.0)
        }.sortedByDescending { it.score }.take(topK)
    }

    private val CATS = mapOf(
        "Programación" to listOf("funcion", "variable", "codigo", "algoritmo", "compilador", "clase", "kotlin", "python", "javascript", "html", "api", "bug", "software"),
        "Matemáticas" to listOf("ecuacion", "derivada", "integral", "teorema", "algebra", "geometria", "calculo", "matriz", "probabilidad", "funcion lineal"),
        "Ciencia" to listOf("celula", "atomo", "energia", "fisica", "quimica", "biologia", "molecula", "experimento", "hipotesis", "organismo", "diabetes", "insulina"),
        "Historia" to listOf("imperio", "revolucion", "guerra", "siglo", "conquista", "civilizacion", "independencia", "tributo", "rey", "historia"),
        "Videojuegos" to listOf("jugador", "nivel", "personaje", "sprite", "motor", "mecanica", "enemigo", "videojuego", "unity", "godot"),
        "Diseño" to listOf("tipografia", "paleta", "color", "interfaz", "layout", "ilustracion", "diseno", "animacion", "manga"),
        "Escuela" to listOf("tarea", "materia", "examen", "exposicion", "alumno", "maestro", "bachillerato", "investigacion", "resumen")
    )
    private val CODE_EXT = setOf("kt", "java", "py", "js", "ts", "html", "css", "c", "cpp", "h", "cs", "go", "rs", "json", "xml", "sh", "sql", "gd", "lua")

    fun classify(fileName: String, sample: String): String {
        val ext = fileName.substringAfterLast('.', "").lowercase()
        if (ext in CODE_EXT) return "Código"
        val f = fold(sample.take(8000))
        val best = CATS.maxByOrNull { (_, kws) -> kws.sumOf { k -> if (f.contains(k)) 1 else 0 as Int } }
        val score = best?.value?.sumOf { k -> if (f.contains(k)) 1 else 0 as Int } ?: 0
        return if (best != null && score >= 2) best.key else "General"
    }
}

object Chunker {
    /** Divide en fragmentos de ~[max] caracteres respetando párrafos, con [overlap] de solape. */
    fun chunk(text: String, max: Int = 900, overlap: Int = 120): List<String> {
        val clean = text.replace("\r\n", "\n").replace('\u0000', ' ').trim()
        if (clean.isEmpty()) return emptyList()
        val paras = clean.split(Regex("\n\\s*\n")).map { it.trim() }.filter { it.isNotEmpty() }
        val out = ArrayList<String>()
        val cur = StringBuilder()
        fun flush() {
            if (cur.isNotBlank()) {
                val t = cur.toString().trim()
                out.add(t)
                cur.clear()
                if (overlap > 0 && t.length > overlap) cur.append(t.takeLast(overlap).substringAfter(' ', t.takeLast(overlap))).append(' ')
            }
        }
        for (p in paras) {
            if (p.length > max) {
                flush(); cur.clear()
                var i = 0
                while (i < p.length) {
                    var end = min(p.length, i + max)
                    if (end < p.length) {
                        val cut = p.lastIndexOf(". ", end).takeIf { it > i + max / 2 } ?: p.lastIndexOf(' ', end).takeIf { it > i + max / 2 }
                        if (cut != null) end = cut + 1
                    }
                    out.add(p.substring(i, end).trim())
                    i = max(end - overlap, i + 1).let { if (end >= p.length) p.length else it }
                }
            } else {
                if (cur.length + p.length + 2 > max) flush()
                cur.append(p).append("\n\n")
            }
        }
        if (cur.isNotBlank()) out.add(cur.toString().trim())
        return out.filter { it.isNotBlank() }
    }
}

object Calc {
    /** Evaluador matemático seguro (sin eval ni ejecución de código). */
    fun eval(src: String): Double {
        val p = Parser(src.replace(" ", "").replace("×", "*").replace("÷", "/").replace("π", "pi"))
        val v = p.expr()
        require(p.done()) { "Símbolo inesperado en la posición ${p.pos}" }
        return v
    }

    fun format(d: Double): String = if (d == floor(d) && abs(d) < 1e15) d.toLong().toString() else "%.10g".format(d).trimEnd('0').trimEnd('.')

    private class Parser(val s: String) {
        var pos = 0
        fun done() = pos >= s.length
        private fun peek() = if (pos < s.length) s[pos] else '\u0000'
        private fun eat(c: Char): Boolean = if (peek() == c) { pos++; true } else false

        fun expr(): Double {
            var v = term()
            while (true) v = if (eat('+')) v + term() else if (eat('-')) v - term() else return v
        }
        private fun term(): Double {
            var v = factor()
            while (true) v = if (eat('*')) v * factor() else if (eat('/')) v / factor() else if (eat('%')) v % factor() else return v
        }
        private fun factor(): Double {
            val b = unary()
            return if (eat('^')) b.pow(factor()) else b
        }
        private fun unary(): Double = if (eat('-')) -unary() else if (eat('+')) unary() else primary()
        private fun primary(): Double {
            if (eat('(')) { val v = expr(); require(eat(')')) { "Falta )" }; return v }
            val st = pos
            if (peek().isDigit() || peek() == '.') {
                while (peek().isDigit() || peek() == '.') pos++
                return s.substring(st, pos).toDoubleOrNull() ?: throw IllegalArgumentException("Número inválido")
            }
            while (peek().isLetter()) pos++
            val name = s.substring(st, pos)
            require(name.isNotEmpty()) { "Expresión inválida" }
            if (!eat('(')) return when (name) { "pi" -> PI; "e" -> E; else -> throw IllegalArgumentException("Desconocido: $name") }
            val args = ArrayList<Double>()
            if (!eat(')')) { do { args.add(expr()) } while (eat(',')); require(eat(')')) { "Falta )" } }
            fun a(i: Int) = args.getOrNull(i) ?: throw IllegalArgumentException("Faltan argumentos en $name")
            return when (name) {
                "sqrt" -> sqrt(a(0)); "sin" -> sin(a(0)); "cos" -> cos(a(0)); "tan" -> tan(a(0))
                "asin" -> asin(a(0)); "acos" -> acos(a(0)); "atan" -> atan(a(0))
                "ln" -> ln(a(0)); "log" -> log10(a(0)); "exp" -> exp(a(0)); "abs" -> abs(a(0))
                "floor" -> floor(a(0)); "ceil" -> ceil(a(0)); "round" -> round(a(0))
                "min" -> min(a(0), a(1)); "max" -> max(a(0), a(1)); "pow" -> a(0).pow(a(1))
                "deg" -> Math.toDegrees(a(0)); "rad" -> Math.toRadians(a(0))
                else -> throw IllegalArgumentException("Función desconocida: $name")
            }
        }
    }
}

object FileBlocks {
    private val BLOCK = Regex("=== FILE: (.+?) ===\\r?\\n(.*?)\\r?\\n=== END ===", RegexOption.DOT_MATCHES_ALL)
    private val FENCE = Regex("```[a-zA-Z]*\\r?\\n(.*?)```", RegexOption.DOT_MATCHES_ALL)

    /** Extrae archivos de la respuesta del modelo. Formato: "=== FILE: ruta ===\n...\n=== END ===". */
    fun parse(reply: String): List<Pair<String, String>> {
        val found = BLOCK.findAll(reply).map { it.groupValues[1].trim() to stripFence(it.groupValues[2]) }.toList()
        if (found.isNotEmpty()) return found
        val html = FENCE.findAll(reply).map { it.groupValues[1] }.firstOrNull { it.contains("<html", true) || it.contains("<!doctype", true) }
        return if (html != null) listOf("index.html" to html.trim()) else emptyList()
    }

    private fun stripFence(c: String): String {
        val t = c.trim()
        return if (t.startsWith("```")) t.substringAfter('\n').removeSuffix("```").trimEnd() else t
    }

    /** Une CSS y JS del proyecto dentro del HTML para la vista previa aislada. */
    fun inlineAssets(html: String, read: (String) -> String?): String {
        var out = html.replace(Regex("<link[^>]*href=[\"']([^\"']+\\.css)[\"'][^>]*>")) { m ->
            read(m.groupValues[1])?.let { "<style>\n$it\n</style>" } ?: m.value
        }
        out = out.replace(Regex("<script[^>]*src=[\"']([^\"']+\\.js)[\"'][^>]*>\\s*</script>")) { m ->
            read(m.groupValues[1])?.let { "<script>\n$it\n</script>" } ?: m.value
        }
        return out
    }
}

object Dataset {
    fun esc(s: String): String = buildString {
        for (c in s) when (c) {
            '"' -> append("\\\""); '\\' -> append("\\\\"); '\n' -> append("\\n"); '\r' -> append("\\r"); '\t' -> append("\\t")
            else -> if (c < ' ') append("\\u%04x".format(c.code)) else append(c)
        }
    }
    fun chatLine(q: String, a: String) = "{\"messages\":[{\"role\":\"user\",\"content\":\"${esc(q)}\"},{\"role\":\"assistant\",\"content\":\"${esc(a)}\"}]}"
    fun alpacaLine(q: String, a: String) = "{\"instruction\":\"${esc(q)}\",\"input\":\"\",\"output\":\"${esc(a)}\"}"
}

/** Rutas de proyecto seguras: nunca salen de la carpeta del proyecto. */
object SafePath {
    fun normalize(rel: String): String? {
        val parts = rel.replace('\\', '/').split('/').filter { it.isNotEmpty() && it != "." }
        if (parts.isEmpty() || parts.any { it == ".." || it.startsWith(".history") || it.length > 80 }) return null
        if (parts.any { !Regex("[\\p{L}\\p{N}._ -]+").matches(it) }) return null
        return parts.joinToString("/")
    }
}
