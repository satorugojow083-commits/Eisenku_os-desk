package com.eisenku.neural.ui

import android.app.Application
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.eisenku.neural.NeuralApp
import com.eisenku.neural.core.*
import com.eisenku.neural.core.pure.*
import com.eisenku.neural.data.*
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*
import java.io.File

class AppViewModel(private val app: Application) : AndroidViewModel(app) {
    private val a = app as NeuralApp
    val db = a.db
    val sandbox = a.sandbox
    val speaker = a.speaker

    val settings = Prefs.flow(app).stateIn(viewModelScope, SharingStarted.Eagerly, Settings())
    val engineState = a.engine.state
    val loadedModel = a.models.loaded

    val docs = MutableStateFlow<List<Doc>>(emptyList())
    val memories = MutableStateFlow<List<MemoryItem>>(emptyList())
    val convs = MutableStateFlow<List<Conversation>>(emptyList())
    val qa = MutableStateFlow<List<QA>>(emptyList())
    val registry = MutableStateFlow<List<RegEntry>>(emptyList())
    val logs = MutableStateFlow<List<LogEntry>>(emptyList())
    val models = MutableStateFlow<List<ModelEntry>>(emptyList())
    val projects = MutableStateFlow<List<Project>>(emptyList())
    val chunkCount = MutableStateFlow(0)
    val docTotal = MutableStateFlow(0)
    val memTotal = MutableStateFlow(0)
    val qaTotal = MutableStateFlow(0)
    val device = MutableStateFlow(Device.read(app))

    val currentConv = MutableStateFlow(-1L)
    val messages = MutableStateFlow<List<Message>>(emptyList())
    val streaming = MutableStateFlow<String?>(null)
    val generating = MutableStateFlow(false)
    val memoryDirty = MutableStateFlow(false)
    val toast = MutableStateFlow<String?>(null)
    val progress = MutableStateFlow<Float?>(null)
    val busyLabel = MutableStateFlow<String?>(null)
    val searchHits = MutableStateFlow<List<Text.Scored>>(emptyList())
    private var replay: String? = null
    private var genJob: Job? = null

    // Laboratorio
    val currentProject = MutableStateFlow<Project?>(null)
    val files = MutableStateFlow<List<String>>(emptyList())
    val openFile = MutableStateFlow<String?>(null)
    val fileText = MutableStateFlow("")
    val consoleErrors = MutableStateFlow<List<String>>(emptyList())
    val agentLog = MutableStateFlow<List<String>>(emptyList())
    val agentBusy = MutableStateFlow(false)
    val agentStream = MutableStateFlow("")

    init {
        viewModelScope.launch {
            refreshAll()
            val st = Prefs.flow(app).first()
            if (st.autoLoadModel && st.activeModelId >= 0) models.value.firstOrNull { it.id == st.activeModelId }?.let { loadModel(it) }
        }
    }

    fun say(msg: String) { toast.value = msg }
    fun set(change: (Settings) -> Settings) { viewModelScope.launch { Prefs.update(app, change) } }

    suspend fun refreshAll() {
        docs.value = db.documents(); memories.value = db.memories(); convs.value = db.conversations(); qa.value = db.qaList()
        registry.value = db.registry(); logs.value = db.logs(); models.value = db.models(); projects.value = db.projects(); chunkCount.value = db.count("chunks"); docTotal.value = db.count("documents"); memTotal.value = db.count("memory"); qaTotal.value = db.count("qa")
        device.value = Device.read(app)
    }
    fun refresh() { viewModelScope.launch { refreshAll() } }

    // ---------------- Modelos ----------------
    fun systemPrompt(): String = MemoryPrompt.system(settings.value.systemPrompt, memories.value, settings.value.useMemory)

    fun importModel(uri: Uri) = viewModelScope.launch {
        busyLabel.value = "Importando modelo…"; progress.value = 0f
        a.models.import(uri) { progress.value = it }.onSuccess { say("Modelo importado: ${it.name}") }.onFailure { say(it.message ?: "No se pudo importar") }
        progress.value = null; busyLabel.value = null; refreshAll()
    }

    fun loadModel(m: ModelEntry) = viewModelScope.launch {
        val info = Device.read(app); val p = Device.profile(info, settings.value.perfMode)
        if (Device.fit(m, info, p) == Fit.TOO_BIG) { say("Este modelo es demasiado grande para el perfil ${p.label}."); return@launch }
        busyLabel.value = "Cargando ${m.name}…"
        a.models.load(m, systemPrompt()).onSuccess { say("Modelo listo"); set { it.copy(activeModelId = m.id) }; memoryDirty.value = false }
            .onFailure { say("No se pudo cargar: ${it.message ?: it::class.simpleName}") }
        busyLabel.value = null; refreshAll()
    }
    fun unloadModel() { a.models.unload(); say("Modelo descargado de la memoria") }
    fun deleteModel(m: ModelEntry) = viewModelScope.launch { a.models.delete(m); refreshAll() }
    fun bench() = viewModelScope.launch {
        if (!a.models.ready) { say("Carga un modelo primero"); return@launch }
        busyLabel.value = "Midiendo velocidad…"
        runCatching { a.models.bench() }.onSuccess { say(it.lines().lastOrNull { l -> l.isNotBlank() } ?: it) }.onFailure { say(it.message ?: "Error") }
        busyLabel.value = null
    }
    fun applyMemory() = viewModelScope.launch {
        busyLabel.value = "Aplicando memoria…"; a.models.fresh(systemPrompt()); memoryDirty.value = false; busyLabel.value = null
    }

    // ---------------- Chat ----------------
    fun newChat() { currentConv.value = -1; messages.value = emptyList(); replay = null; resetContext() }
    private fun resetContext() { if (a.models.ready) viewModelScope.launch { a.models.fresh(systemPrompt()) } }

    fun openChat(id: Long) = viewModelScope.launch {
        currentConv.value = id; messages.value = db.messages(id)
        replay = messages.value.takeLast(6).joinToString("\n") { (if (it.role == "user") "Usuario: " else "Asistente: ") + it.text.take(300) }.ifBlank { null }
        resetContext()
    }
    fun deleteChat(id: Long) = viewModelScope.launch { db.deleteConversation(id); if (currentConv.value == id) newChat(); refreshAll() }
    private suspend fun reloadMessages() { messages.value = db.messages(currentConv.value); convs.value = db.conversations() }

    fun stop() { genJob?.cancel() }

    fun send(text: String) {
        if (text.isBlank() || generating.value) return
        genJob = viewModelScope.launch {
            generating.value = true
            val sb = StringBuilder(); var mid = -1L
            try {
                val s = settings.value
                var conv = currentConv.value
                if (conv < 0) { conv = db.newConversation(text.trim().take(40)); currentConv.value = conv }
                db.addMessage(conv, "user", text.trim()); reloadMessages()

                Regex("^recuerda(?: que|:)\\s+(.+)", setOf(RegexOption.IGNORE_CASE, RegexOption.DOT_MATCHES_ALL)).find(text.trim())?.let { m ->
                    db.addMemory("hecho", m.groupValues[1].trim(), true); memories.value = db.memories(); memoryDirty.value = a.models.ready
                    db.log("usuario", "Memoria añadida", m.groupValues[1].take(80))
                    db.addMessage(conv, "assistant", "✅ Guardado en la memoria: ${m.groupValues[1].trim()}"); reloadMessages(); return@launch
                }

                val hits = if (s.useRag) a.rag.retrieve(text, s.ragTopK) else emptyList()
                val sources = hits.mapIndexed { i, h -> "[${i + 1}] ${h.title}" }.joinToString(" · ")

                if (!a.models.ready) {
                    val body = if (hits.isEmpty()) "No hay un modelo cargado y la biblioteca no tiene fragmentos relevantes.\nVe a **Modelos** para importar un archivo .gguf."
                    else "🔎 Sin modelo activo — modo búsqueda. Fragmentos más relevantes de tu biblioteca:\n\n" + hits.mapIndexed { i, h -> "[${i + 1}] ${h.title}\n${h.text.take(500)}" }.joinToString("\n\n")
                    db.addMessage(conv, "assistant", body, sources); reloadMessages(); return@launch
                }

                val ctxBlock = if (hits.isEmpty()) "" else "Usa este CONTEXTO de la biblioteca local solo si es relevante y cita [n].\n\nCONTEXTO:\n${a.rag.contextBlock(hits)}\n\n"
                val prev = replay?.let { "Conversación previa:\n$it\n\n" } ?: ""; replay = null
                val prompt = if (ctxBlock.isEmpty() && prev.isEmpty()) text.trim() else "$prev${ctxBlock}PREGUNTA: ${text.trim()}"
                mid = db.addMessage(conv, "assistant", "", sources); reloadMessages()
                a.models.generate(prompt, s.predictLength).collect { sb.append(it); streaming.value = sb.toString() }
                db.log("sistema", "Respuesta generada", "${sb.length} caracteres")
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                say("Error del motor: ${e.message ?: e::class.simpleName}")
            } finally {
                withContext(NonCancellable) {
                    if (mid >= 0) db.updateMessage(mid, sb.toString().ifBlank { "(sin respuesta)" })
                    streaming.value = null; generating.value = false
                    if (currentConv.value >= 0) reloadMessages()
                }
            }
        }
    }

    fun rate(m: Message, rating: Int, correction: String = "") = viewModelScope.launch {
        val idx = messages.value.indexOfFirst { it.id == m.id }
        val q = messages.value.take(idx).lastOrNull { it.role == "user" }?.text ?: return@launch
        db.addQA(q, m.text, rating, correction); qa.value = db.qaList(); say(if (rating > 0) "Marcada como buena respuesta" else "Corrección guardada")
    }
    fun saveMemoryFrom(text: String) = viewModelScope.launch { db.addMemory("hecho", text.take(400)); memories.value = db.memories(); memoryDirty.value = a.models.ready; say("Guardado en memoria") }

    // ---------------- Biblioteca ----------------
    fun importDocs(uris: List<Uri>) = viewModelScope.launch {
        for ((i, u) in uris.withIndex()) {
            busyLabel.value = "Indexando ${i + 1}/${uris.size}…"; progress.value = 0f
            a.knowledge.importUri(u) { progress.value = it }
                .onSuccess { say("✓ ${it.title}: ${it.chunks} fragmentos · ${it.category}") }.onFailure { say(it.message ?: "Error al importar") }
        }
        progress.value = null; busyLabel.value = null; refreshAll()
    }
    fun importPackage(uri: Uri) = viewModelScope.launch {
        busyLabel.value = "Importando paquete…"
        a.packages.import(uri) { n -> busyLabel.value = "Importando paquete… $n elementos" }.onSuccess { say("Paquete importado: $it"); memoryDirty.value = a.models.ready && it.memories > 0 }.onFailure { say(it.message ?: "No se pudo importar el paquete") }
        busyLabel.value = null; refreshAll()
    }
    fun addNote(title: String, text: String) = viewModelScope.launch {
        a.knowledge.addNote(title.ifBlank { "Nota" }, text).onSuccess { say("Nota indexada") }.onFailure { say(it.message ?: "Error") }; refreshAll()
    }
    fun deleteDoc(d: Doc) = viewModelScope.launch { db.deleteDocument(d.id); db.log("usuario", "Documento eliminado", d.title); refreshAll() }
    fun toggleDoc(d: Doc) = viewModelScope.launch { db.setDocEnabled(d.id, !d.enabled); refreshAll() }
    fun search(q: String) = viewModelScope.launch { searchHits.value = a.rag.retrieve(q, 8) }

    // ---------------- Memoria / entrenamiento ----------------
    fun addMemory(kind: String, text: String) = viewModelScope.launch { db.addMemory(kind, text, true); memories.value = db.memories(); memoryDirty.value = a.models.ready }
    fun deleteMemory(id: Long) = viewModelScope.launch { db.deleteMemory(id); memories.value = db.memories(); memoryDirty.value = a.models.ready }
    fun pinMemory(id: Long) = viewModelScope.launch { db.toggleMemoryPin(id); memories.value = db.memories() }
    fun addQA(q: String, a2: String) = viewModelScope.launch { db.addQA(q, a2, 1); qa.value = db.qaList() }
    fun rateQA(id: Long, r: Int, c: String) = viewModelScope.launch { db.rateQA(id, r, c); qa.value = db.qaList() }
    fun deleteQA(id: Long) = viewModelScope.launch { db.deleteQA(id); qa.value = db.qaList() }
    fun snapshotKnowledge() = viewModelScope.launch {
        val note = "${docTotal.value} documentos · ${chunkCount.value} fragmentos · ${memTotal.value} recuerdos · ${qaTotal.value} ejemplos"
        db.addRegistry("versión", "Instantánea de conocimientos", note); db.log("usuario", "Versión registrada", note); refreshAll(); say("Versión registrada")
    }

    fun exportDataset(uri: Uri, alpaca: Boolean) = viewModelScope.launch {
        val good = qa.value.filter { it.rating > 0 || it.correction.isNotBlank() }
        if (good.isEmpty()) { say("No hay ejemplos aprobados ni corregidos para exportar."); return@launch }
        val body = good.joinToString("\n") { val ans = it.correction.ifBlank { it.answer }; if (alpaca) Dataset.alpacaLine(it.question, ans) else Dataset.chatLine(it.question, ans) }
        withContext(Dispatchers.IO) { app.contentResolver.openOutputStream(uri)!!.use { it.write(body.toByteArray()) } }
        db.addRegistry("dataset", if (alpaca) "Alpaca JSONL" else "Chat JSONL", "${good.size} ejemplos exportados"); refreshAll(); say("Exportados ${good.size} ejemplos")
    }

    // ---------------- Proyectos y laboratorio ----------------
    fun createProject(name: String) = viewModelScope.launch {
        val id = db.addProject(name.ifBlank { "Proyecto" }); db.log("usuario", "Proyecto creado", name)
        sandbox.write(id, "index.html", "<!doctype html>\n<html lang=\"es\"><head><meta charset=\"utf-8\"><title>$name</title></head>\n<body style=\"background:#08080d;color:#39ff88;font-family:sans-serif\"><h1>$name</h1></body></html>", "sistema")
        refreshAll(); projects.value.firstOrNull { it.id == id }?.let { openProject(it) }
    }
    fun deleteProject(p: Project) = viewModelScope.launch {
        sandbox.deleteProject(p.id); db.deleteProject(p.id); if (currentProject.value?.id == p.id) currentProject.value = null; refreshAll()
    }
    fun openProject(p: Project) = viewModelScope.launch {
        currentProject.value = p; consoleErrors.value = emptyList(); files.value = sandbox.list(p.id)
        files.value.firstOrNull()?.let { selectFile(it) } ?: run { openFile.value = null; fileText.value = "" }
    }
    fun selectFile(rel: String) = viewModelScope.launch { val p = currentProject.value ?: return@launch; openFile.value = rel; fileText.value = sandbox.read(p.id, rel) ?: "" }
    fun saveFile(rel: String, text: String) = viewModelScope.launch {
        val p = currentProject.value ?: return@launch
        if (sandbox.write(p.id, rel, text, "usuario")) { files.value = sandbox.list(p.id); openFile.value = rel; say("Guardado") } else say("Ruta o tamaño no válido")
    }
    fun deleteFile(rel: String) = viewModelScope.launch {
        val p = currentProject.value ?: return@launch
        if (sandbox.delete(p.id, rel)) { files.value = sandbox.list(p.id); files.value.firstOrNull()?.let { selectFile(it) } ?: run { openFile.value = null; fileText.value = "" } }
    }
    fun restoreVersion(rel: String, snap: File) = viewModelScope.launch { val p = currentProject.value ?: return@launch; sandbox.restore(p.id, rel, snap); selectFile(rel); say("Versión restaurada") }
    fun exportProject(uri: Uri) = viewModelScope.launch {
        val p = currentProject.value ?: return@launch
        app.contentResolver.openOutputStream(uri)?.let { sandbox.zip(p.id, it) }; say("Proyecto exportado (.zip)")
    }

    suspend fun previewHtml(): String? {
        val p = currentProject.value ?: return null
        val index = sandbox.read(p.id, "index.html") ?: return null
        val cache = HashMap<String, String?>(); for (f in sandbox.list(p.id)) cache[f] = sandbox.read(p.id, f)
        val html = FileBlocks.inlineAssets(index) { cache[it.removePrefix("./").removePrefix("/")] }
        val hook = "<script>window.onerror=function(m,s,l){console.error('Error: '+m+' (línea '+l+')')};window.addEventListener('unhandledrejection',function(e){console.error('Promesa rechazada: '+e.reason)});</script>"
        return if (html.contains("<head>", true)) html.replaceFirst(Regex("<head>", RegexOption.IGNORE_CASE), "<head>$hook") else hook + html
    }
    fun consoleError(m: String) { if (consoleErrors.value.size < 20) consoleErrors.value = consoleErrors.value + m }
    fun clearConsole() { consoleErrors.value = emptyList() }

    private fun alog(s: String) { agentLog.value = agentLog.value + s }
    private suspend fun collect(f: Flow<String>): String { val sb = StringBuilder(); f.collect { sb.append(it); agentStream.value = sb.takeLast(500).toString() }; agentStream.value = ""; return sb.toString() }

    private suspend fun applyReply(pid: Long, reply: String) {
        val fs = FileBlocks.parse(reply)
        if (fs.isEmpty()) { alog("⚠️ El modelo no devolvió archivos en el formato esperado. Prueba con un modelo más grande o con una tarea más concreta."); return }
        for ((path, content) in fs) alog(if (sandbox.write(pid, path, content, "IA")) "✅ $path (${content.length} caracteres)" else "🚫 Rechazado por el sandbox: $path")
        files.value = sandbox.list(pid); files.value.firstOrNull { it == "index.html" }?.let { selectFile(it) }
    }

    fun runAgent(task: String, fix: Boolean = false) {
        val p = currentProject.value ?: return
        if (!a.models.ready) { say("Carga un modelo en Modelos para usar el agente."); return }
        if (agentBusy.value) return
        viewModelScope.launch {
            agentBusy.value = true; if (!fix) agentLog.value = emptyList()
            try {
                if (fix) {
                    alog("🛠️ Corrigiendo con ${consoleErrors.value.size} error(es) de consola…")
                    val src = files.value.take(6).associateWith { sandbox.read(p.id, it) ?: "" }
                    a.models.fresh(Agent.WEB_SYSTEM)
                    applyReply(p.id, collect(a.models.generate(Agent.fixPrompt(src, consoleErrors.value), 2048)))
                    consoleErrors.value = emptyList()
                } else {
                    alog("🧠 Planificando…"); a.models.fresh(Agent.WEB_SYSTEM)
                    val plan = collect(a.models.generate(Agent.planPrompt(task), 300)); alog("Plan:\n${plan.trim()}")
                    alog("✍️ Generando archivos…"); a.models.fresh(Agent.WEB_SYSTEM)
                    applyReply(p.id, collect(a.models.generate(Agent.buildPrompt(task, plan), 2048)))
                }
                alog("▶ Abre la vista previa. Si hay errores de consola aparecerán aquí y podrás pedir la corrección.")
            } catch (e: CancellationException) { throw e } catch (e: Exception) { alog("❌ ${e.message ?: e::class.simpleName}") }
            finally { agentBusy.value = false; runCatching { a.models.fresh(systemPrompt()) } }
        }
    }

    // ---------------- Personalización: fondo ----------------
    fun setBackgroundImage(uri: Uri) = viewModelScope.launch {
        val path = withContext(Dispatchers.IO) {
            runCatching {
                val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                app.contentResolver.openInputStream(uri)!!.use { BitmapFactory.decodeStream(it, null, o) }
                var ss = 1; while (o.outWidth / ss > 2000 || o.outHeight / ss > 2000) ss *= 2
                val bmp = app.contentResolver.openInputStream(uri)!!.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = ss }) }!!
                File(app.filesDir, "bg").listFiles()?.forEach { it.delete() }
                val f = File(app.filesDir, "bg/bg_${System.currentTimeMillis()}.jpg").apply { parentFile?.mkdirs() }
                f.outputStream().use { bmp.compress(Bitmap.CompressFormat.JPEG, 88, it) }; f.absolutePath
            }.getOrNull()
        }
        if (path != null) set { it.copy(bgMode = "image", bgImagePath = path) } else say("No se pudo cargar la imagen")
    }

    // ---------------- Autodiagnóstico ----------------
    suspend fun selfTest(): List<String> {
        val out = ArrayList<String>()
        fun t(name: String, ok: Boolean) { out.add((if (ok) "✅ " else "❌ ") + name) }
        t("Calculadora: 2+3*4 = 14", runCatching { Calc.eval("2+3*4") == 14.0 }.getOrDefault(false))
        t("Fragmentador de texto", Chunker.chunk("a ".repeat(3000)).size > 1)
        t("Sandbox bloquea rutas fuera del proyecto", SafePath.normalize("../x") == null && SafePath.normalize("a/../../x") == null)
        val ok = runCatching {
            val id = db.addDocument("__autotest__", "test", "General", listOf("El quetzal es un ave de Guatemala"))
            val found = db.search(Text.matchQuery("quetzal"), 5).any { it.docId == id }
            db.deleteDocument(id); found
        }.getOrDefault(false)
        t("Base de datos + búsqueda de texto completo (FTS4)", ok)
        t("Motor llama.cpp: estado ${engineState.value::class.simpleName}", engineState.value !is com.arm.aichat.InferenceEngine.State.Error)
        db.log("sistema", "Autodiagnóstico", out.joinToString(" ").take(200)); logs.value = db.logs()
        return out
    }
}
