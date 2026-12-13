package com.eisenku.neural.ui

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.eisenku.neural.core.Capabilities
import com.eisenku.neural.core.Status
import com.eisenku.neural.core.pure.Calc
import com.eisenku.neural.data.Doc
import java.text.DateFormat
import java.util.Date

private fun fmt(t: Long) = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(t))

// ---------------- Biblioteca ----------------
@Composable
fun LibraryScreen(vm: AppViewModel) {
    val ui = LocalUi.current
    val docs by vm.docs.collectAsState(); val chunks by vm.chunkCount.collectAsState(); val hits by vm.searchHits.collectAsState()
    var q by remember { mutableStateOf("") }; var del by remember { mutableStateOf<Doc?>(null) }
    var note by remember { mutableStateOf(false) }; var nTitle by remember { mutableStateOf("") }; var nText by remember { mutableStateOf("") }
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { l -> if (l.isNotEmpty()) vm.importDocs(l) }
    val pickPkg = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { u -> u?.let { vm.importPackage(it) } }
    LaunchedEffect(Unit) { vm.refresh() }
    Page {
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Biblioteca de conocimientos")
            Sub("${vm.docTotal.collectAsState().value} documentos · $chunks fragmentos indexados (se listan los 300 más recientes). Importa TXT, Markdown, PDF con texto o código. Se clasifican solos y se buscan sin conexión.")
            Sub("Importante: agregar documentos NO entrena el modelo; la IA los consulta al responder (recuperación aumentada).")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                NButton("＋ Importar archivos") { pick.launch(arrayOf("*/*")) }
                NButton("✎ Pegar texto", outlined = true) { note = true }
            }
            NButton("📦 Importar paquete de conocimiento (.zip / .jsonl)", outlined = true) { pickPkg.launch(arrayOf("*/*")) }
            Sub("Paquetes creados por otra IA: documentos, recuerdos y ejemplos. Ver PLANTILLA_PARA_OTRAS_IA.md.")
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Probar búsqueda")
            AppField(q, { q = it }, "¿Qué buscas en tu biblioteca?")
            NButton("Buscar", enabled = q.isNotBlank()) { vm.search(q) }
            hits.forEachIndexed { i, h -> Text("[${i + 1}] ${h.title}", fontWeight = FontWeight.Bold, color = ui.primary); Sub(h.text.take(400)) }
        }
        docs.forEach { d ->
            GlassCard(Modifier.fillMaxWidth()) {
                Text(d.title, fontWeight = FontWeight.Bold)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                    Badge(d.category, ui.secondary); Badge("${d.chunks} fragm.", ui.primary); Badge("v${d.version}", ui.primary); Badge(d.type, ui.primary)
                }
                Sub("Añadido ${fmt(d.created)}")
                Row(verticalAlignment = Alignment.CenterVertically) { Text("Usar en respuestas", Modifier.weight(1f)); Switch(d.enabled, { vm.toggleDoc(d) }); TextButton({ del = d }) { Text("🗑") } }
            }
        }
    }
    del?.let { d -> Confirm("Eliminar documento", "Se borrará «${d.title}» y sus ${d.chunks} fragmentos.", { vm.deleteDoc(d); del = null }, { del = null }) }
    if (note) AlertDialog(onDismissRequest = { note = false }, title = { Text("Nueva nota") },
        text = { Column(verticalArrangement = Arrangement.spacedBy(8.dp)) { AppField(nTitle, { nTitle = it }, "Título"); AppField(nText, { nText = it }, "Contenido", singleLine = false) } },
        confirmButton = { TextButton({ vm.addNote(nTitle, nText); note = false; nTitle = ""; nText = "" }, enabled = nText.isNotBlank()) { Text("Indexar") } },
        dismissButton = { TextButton({ note = false }) { Text("Cancelar") } })
}

// ---------------- Entrenamiento ----------------
@Composable
fun TrainingScreen(vm: AppViewModel) {
    val ui = LocalUi.current
    val qa by vm.qa.collectAsState(); val reg by vm.registry.collectAsState()
    var q by remember { mutableStateOf("") }; var a by remember { mutableStateOf("") }
    var fix by remember { mutableStateOf<com.eisenku.neural.data.QA?>(null) }; var fixText by remember { mutableStateOf("") }
    var alpaca by remember { mutableStateOf(false) }
    val pickDs = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { u -> u?.let { vm.importPackage(it) } }
    val export = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { u -> u?.let { vm.exportDataset(it, alpaca) } }
    Page {
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Tres cosas distintas")
            Text("📚 Biblioteca: documentos que la IA consulta. No cambia el modelo.")
            Text("💾 Memoria: datos fijos que se añaden al prompt de sistema. No cambia el modelo.")
            Text("🎓 Entrenamiento real: modifica los pesos (LoRA). NO se hace en el dispositivo; aquí preparas y exportas el dataset para entrenar en un PC de ≥16 GB.")
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Añadir ejemplo de pregunta y respuesta")
            AppField(q, { q = it }, "Pregunta"); AppField(a, { a = it }, "Respuesta ideal", singleLine = false)
            NButton("Guardar ejemplo", enabled = q.isNotBlank() && a.isNotBlank()) { vm.addQA(q, a); q = ""; a = "" }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            val good = qa.count { it.rating > 0 || it.correction.isNotBlank() }
            Title("Dataset")
            Sub("${vm.qaTotal.collectAsState().value} ejemplos · $good de los últimos 300 aprobados o corregidos (solo estos se exportan; la corrección reemplaza la respuesta).")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                NButton("Exportar chat JSONL") { alpaca = false; export.launch("eisenku_dataset_chat.jsonl") }
                NButton("Exportar Alpaca", outlined = true) { alpaca = true; export.launch("eisenku_dataset_alpaca.jsonl") }
            }
            NButton("📥 Importar dataset o paquete (.jsonl / .zip)", outlined = true) { pickDs.launch(arrayOf("*/*")) }
            NButton("Registrar versión de conocimientos", outlined = true) { vm.snapshotKnowledge() }
        }
        qa.forEach { e ->
            GlassCard(Modifier.fillMaxWidth()) {
                Text("P: ${e.question}", fontWeight = FontWeight.Bold); Text("R: ${e.answer.take(500)}")
                if (e.correction.isNotBlank()) Text("Corrección: ${e.correction}", color = ui.secondary)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Badge(when { e.rating > 0 -> "Buena"; e.rating < 0 -> "Mala"; else -> "Sin evaluar" }, if (e.rating > 0) ui.secondary else if (e.rating < 0) Color(0xFFFF5470) else ui.primary)
                    TextButton({ vm.rateQA(e.id, 1, e.correction) }) { Text("👍") }
                    TextButton({ fix = e; fixText = e.correction }) { Text("✎ Corregir") }
                    TextButton({ vm.deleteQA(e.id) }) { Text("🗑") }
                }
            }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Registro de versiones")
            if (reg.isEmpty()) Sub("Aquí aparecen modelos importados, documentos indexados, datasets y versiones.")
            reg.take(40).forEach { Text("${it.kind.uppercase()} · ${it.name}", fontWeight = FontWeight.SemiBold); Sub("${fmt(it.created)} — ${it.note}") }
        }
    }
    fix?.let { e -> AlertDialog(onDismissRequest = { fix = null }, title = { Text("Corregir respuesta") }, text = { AppField(fixText, { fixText = it }, "Respuesta correcta", singleLine = false) },
        confirmButton = { TextButton({ vm.rateQA(e.id, -1, fixText); fix = null }) { Text("Guardar") } }, dismissButton = { TextButton({ fix = null }) { Text("Cancelar") } }) }
}

// ---------------- Memoria ----------------
@Composable
fun MemoryScreen(vm: AppViewModel) {
    val ui = LocalUi.current
    val mem by vm.memories.collectAsState(); val dirty by vm.memoryDirty.collectAsState()
    var text by remember { mutableStateOf("") }; var kind by remember { mutableStateOf("hecho") }
    Page {
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Memoria a largo plazo")
            Sub("Datos que la IA debe tener siempre presentes (hasta 20, los fijados primero). Se guardan en tu dispositivo y se aplican al cargar o reiniciar el contexto del modelo.")
            ChipRow(listOf("hecho" to "Hecho", "preferencia" to "Preferencia", "episodio" to "Episodio"), kind) { kind = it }
            AppField(text, { text = it }, "Nuevo recuerdo", singleLine = false)
            NButton("Guardar en memoria", enabled = text.isNotBlank()) { vm.addMemory(kind, text.trim()); text = "" }
            if (dirty) NButton("Aplicar ahora (reinicia el contexto)", outlined = true) { vm.applyMemory() }
        }
        mem.forEach { m ->
            GlassCard(Modifier.fillMaxWidth()) {
                Text(m.text)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Badge(m.kind, ui.secondary); if (m.pinned) Badge("fijado", ui.primary)
                    Spacer(Modifier.weight(1f))
                    TextButton({ vm.pinMemory(m.id) }) { Text(if (m.pinned) "Soltar" else "Fijar") }
                    TextButton({ vm.deleteMemory(m.id) }) { Text("🗑") }
                }
            }
        }
    }
}

// ---------------- Herramientas ----------------
@Composable
fun ToolsScreen(vm: AppViewModel) {
    val ui = LocalUi.current
    var expr by remember { mutableStateOf("") }; var res by remember { mutableStateOf("") }
    Page {
        GlassCard(Modifier.fillMaxWidth()) {
            Title("🧮 Calculadora exacta")
            Sub("Operadores + - * / % ^, paréntesis, pi, e y funciones: sqrt sin cos tan asin acos atan ln log exp abs floor ceil round min max pow deg rad.")
            AppField(expr, { expr = it }, "Expresión, p. ej. sqrt(2)*pi^2")
            NButton("Calcular", enabled = expr.isNotBlank()) { res = runCatching { Calc.format(Calc.eval(expr)) }.getOrElse { "Error: ${it.message}" } }
            if (res.isNotEmpty()) Text(res, color = ui.secondary, style = MaterialTheme.typography.titleLarge)
        }
        Capabilities.all.groupBy { it.group }.forEach { (g, caps) ->
            GlassCard(Modifier.fillMaxWidth()) {
                Title(g)
                caps.forEach { c ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.Top) {
                        Badge(c.status.label, when (c.status) { Status.AVAILABLE -> ui.secondary; Status.NEEDS_MODEL -> Color(0xFFFFB454); Status.PLANNED -> Color(0xFFFF5470) })
                        Column { Text(c.name, fontWeight = FontWeight.SemiBold); Sub(c.detail) }
                    }
                }
            }
        }
    }
}
