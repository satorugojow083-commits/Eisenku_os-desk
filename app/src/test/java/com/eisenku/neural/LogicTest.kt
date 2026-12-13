package com.eisenku.neural

import com.eisenku.neural.core.pure.*
import org.junit.Assert.*
import org.junit.Test

class LogicTest {
    @Test fun calcBasics() {
        assertEquals(14.0, Calc.eval("2+3*4"), 1e-9)
        assertEquals(-8.0, Calc.eval("-2^3"), 1e-9)
        assertEquals(5.0, Calc.eval("sqrt(25)"), 1e-9)
        assertEquals(Math.PI, Calc.eval("pi"), 1e-9)
        assertEquals("14", Calc.format(14.0))
    }
    @Test fun calcRejectsGarbage() {
        assertThrows(IllegalArgumentException::class.java) { Calc.eval("2+") }
        assertThrows(IllegalArgumentException::class.java) { Calc.eval("system(1)") }
    }
    @Test fun matchQueryDropsStopwordsAndAccents() {
        assertEquals("tributo* OR triple* OR alianza*", Text.matchQuery("¿Cuál era el tributo de la Triple Alianza?"))
        assertEquals("", Text.matchQuery("el de la"))
    }
    @Test fun chunkerRespectsSizeAndKeepsAllText() {
        val txt = (1..60).joinToString("\n\n") { "Párrafo número $it con algo de texto para rellenar la longitud." }
        val ch = Chunker.chunk(txt, 300, 40)
        assertTrue(ch.size > 5)
        assertTrue(ch.all { it.length <= 400 })
        assertTrue(ch.first().contains("número 1 "))
        assertTrue(ch.last().contains("número 60"))
    }
    @Test fun chunkerSplitsHugeParagraph() {
        val ch = Chunker.chunk("palabra ".repeat(2000), 500, 50)
        assertTrue(ch.size >= 30); assertTrue(ch.all { it.length <= 520 })
    }
    @Test fun fileBlocksParse() {
        val r = "Listo:\n=== FILE: index.html ===\n<html></html>\n=== END ===\n=== FILE: js/app.js ===\n```js\nlet a=1\n```\n=== END ==="
        val f = FileBlocks.parse(r)
        assertEquals(listOf("index.html", "js/app.js"), f.map { it.first })
        assertEquals("let a=1", f[1].second)
    }
    @Test fun inlineAssets() {
        val out = FileBlocks.inlineAssets("<link rel=\"stylesheet\" href=\"a.css\"><script src=\"b.js\"></script>") { if (it == "a.css") "body{}" else "x()" }
        assertTrue(out.contains("<style>") && out.contains("<script>\nx()"))
    }
    @Test fun safePathBlocksTraversal() {
        assertNull(SafePath.normalize("../secret")); assertNull(SafePath.normalize("a/../../b")); assertNull(SafePath.normalize(".history/x"))
        assertEquals("js/main.js", SafePath.normalize("/js/main.js"))
    }
    @Test fun datasetEscapes() {
        assertEquals("{\"instruction\":\"a\\\"b\\n\",\"input\":\"\",\"output\":\"ok\"}", Dataset.alpacaLine("a\"b\n", "ok"))
    }
    @Test fun classify() {
        assertEquals("Código", Text.classify("main.kt", "x"))
        assertEquals("Historia", Text.classify("t.txt", "La conquista del imperio y la revolución marcaron el siglo"))
    }
    @Test fun rankPrefersMoreTerms() {
        val hits = listOf(Triple("1", "A", "tributo de maíz"), Triple("1", "A", "tributo y alianza en el imperio"))
        assertTrue(Text.rank(hits, "tributo alianza", 1)[0].text.contains("alianza"))
    }
}
