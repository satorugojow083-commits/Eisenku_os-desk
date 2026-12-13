package com.eisenku.neural.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.arm.aichat.isModelLoaded
import com.eisenku.neural.core.*
import com.eisenku.neural.data.Message

@Composable
fun Page(content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(14.dp), verticalArrangement = Arrangement.spacedBy(12.dp), content = content)
}

@Composable
fun AppField(value: String, onChange: (String) -> Unit, label: String, modifier: Modifier = Modifier, singleLine: Boolean = true) {
    OutlinedTextField(value, onChange, modifier.fillMaxWidth(), label = { Text(label) }, singleLine = singleLine, maxLines = if (singleLine) 1 else 8)
}

@Composable
fun Confirm(title: String, text: String, onYes: () -> Unit, onNo: () -> Unit) {
    AlertDialog(onDismissRequest = onNo, title = { Text(title) }, text = { Text(text) },
        confirmButton = { TextButton(onYes) { Text("Confirmar") } }, dismissButton = { TextButton(onNo) { Text("Cancelar") } })
}

// ---------------- Inicio ----------------
@Composable
fun HomeScreen(vm: AppViewModel, nav: (Screen) -> Unit) {
    val ui = LocalUi.current
    val st by vm.engineState.collectAsState(); val loaded by vm.loadedModel.collectAsState()
    val docs by vm.docTotal.collectAsState(); val chunks by vm.chunkCount.collectAsState(); val mem by vm.memTotal.collectAsState()
    val dev by vm.device.collectAsState()
    val prof = Device.profile(dev, ui.s.perfMode)
    LaunchedEffect(Unit) { vm.refresh() }
    Page {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            if (ui.s.showMascot) Mascot(size = 110.dp, animate = ui.s.animations)
            Column {
                Text("Hola, ${ui.s.userName}", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                Text("EISENKU NEURAL", color = ui.primary, fontWeight = FontWeight.Bold)
                Sub("Innova. Explora. Crea.")
            }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Estado")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                Badge(engineLabel(st), if (st.isModelLoaded) ui.secondary else ui.primary)
                Badge(loaded?.name ?: "Sin modelo", if (loaded != null) ui.secondary else Color(0xFFFFB454))
                Badge(prof.label, ui.primary)
            }
            Sub("Biblioteca: $docs documentos · $chunks fragmentos.  Memoria: $mem recuerdos.")
            if (loaded == null) Sub("Aún no hay modelo. El chat funciona en modo búsqueda sobre tu biblioteca hasta que importes un .gguf.")
        }
        val av = Capabilities.all.count { it.status == Status.AVAILABLE }; val nm = Capabilities.all.count { it.status == Status.NEEDS_MODEL }; val pl = Capabilities.all.count { it.status == Status.PLANNED }
        GlassCard(Modifier.fillMaxWidth(), onClick = { nav(Screen.TOOLS) }) {
            Title("Capacidades (lista honesta)")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Badge("$av disponibles", ui.secondary); Badge("$nm requieren modelo", Color(0xFFFFB454)); Badge("$pl pendientes", Color(0xFFFF5470)) }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            NButton("💬 Conversar", Modifier.weight(1f)) { nav(Screen.CHAT) }
            NButton("🧠 Modelos", Modifier.weight(1f), outlined = true) { nav(Screen.MODELS) }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            NButton("📚 Biblioteca", Modifier.weight(1f), outlined = true) { nav(Screen.LIBRARY) }
            NButton("🎨 Personalizar", Modifier.weight(1f), outlined = true) { nav(Screen.SETTINGS) }
        }
    }
}

// ---------------- Conversación ----------------
@Composable
fun ChatScreen(vm: AppViewModel) {
    val ui = LocalUi.current; val s = ui.s
    val msgs by vm.messages.collectAsState(); val stream by vm.streaming.collectAsState(); val gen by vm.generating.collectAsState()
    val convs by vm.convs.collectAsState(); val st by vm.engineState.collectAsState(); val loaded by vm.loadedModel.collectAsState(); val dirty by vm.memoryDirty.collectAsState()
    var input by remember { mutableStateOf("") }; var kb by remember { mutableStateOf(false) }
    var history by remember { mutableStateOf(false) }; var correcting by remember { mutableStateOf<Message?>(null) }; var corrText by remember { mutableStateOf("") }
    val list = rememberLazyListState()
    LaunchedEffect(msgs.size, stream) { if (msgs.isNotEmpty()) list.scrollToItem(msgs.lastIndex) }
    fun send() { if (input.isNotBlank()) { vm.send(input); input = ""; kb = false } }

    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().padding(10.dp, 4.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Badge(if (st.isModelLoaded) (loaded?.name ?: "Modelo listo") else "Modo búsqueda (sin modelo)", if (st.isModelLoaded) ui.secondary else Color(0xFFFFB454))
            Spacer(Modifier.weight(1f))
            if (dirty) TextButton({ vm.applyMemory() }) { Text("Aplicar memoria") }
            TextButton({ history = true }) { Text("Historial") }
            TextButton({ vm.newChat() }) { Text("Nuevo") }
        }
        if (msgs.isEmpty()) Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(24.dp)) {
                if (s.showMascot) Mascot(size = 90.dp, animate = s.animations)
                Text("Pregunta lo que quieras", style = MaterialTheme.typography.titleMedium)
                Sub("Tip: escribe «recuerda que …» para guardar un dato en la memoria.")
            }
        } else LazyColumn(Modifier.weight(1f), state = list, contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(msgs, key = { it.id }) { m ->
                val mine = m.role == "user"
                val text = if (!mine && m.text.isEmpty() && stream != null && m.id == msgs.last().id) stream!! else m.text
                Row(Modifier.fillMaxWidth(), horizontalArrangement = if (mine) Arrangement.End else Arrangement.Start) {
                    Column(Modifier.widthIn(max = 640.dp).clip(RoundedCornerShape(s.corner.dp)).background(if (mine) ui.primary.copy(alpha = .24f) else MaterialTheme.colorScheme.surface.copy(alpha = s.glass)).border(1.dp, ui.primary.copy(alpha = .25f), RoundedCornerShape(s.corner.dp)).padding(ui.pad)) {
                        SelectionContainer { Text(text.ifEmpty { "…" }) }
                        if (!mine && m.sources.isNotBlank()) Sub("Fuentes: ${m.sources}")
                        if (!mine && text.isNotEmpty() && !(gen && m.id == msgs.last().id)) Row {
                            TextButton({ vm.rate(m, 1) }) { Text("👍") }
                            TextButton({ correcting = m; corrText = "" }) { Text("👎") }
                            TextButton({ vm.speaker.speak(text) }) { Text("🔊") }
                            TextButton({ vm.saveMemoryFrom(text) }) { Text("💾") }
                        }
                    }
                }
            }
        }
        // Entrada
        if (s.kbMode == "custom") {
            Row(Modifier.fillMaxWidth().padding(10.dp, 6.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(Modifier.weight(1f).heightIn(min = 48.dp, max = 140.dp).clip(RoundedCornerShape(s.corner.dp)).background(MaterialTheme.colorScheme.surface.copy(alpha = s.glass)).border(1.dp, if (kb) ui.primary else ui.primary.copy(alpha = .3f), RoundedCornerShape(s.corner.dp)).clickable { kb = true }.padding(14.dp, 12.dp)) {
                    if (input.isEmpty()) Text("Escribe aquí…", color = MaterialTheme.colorScheme.onSurface.copy(alpha = .5f)) else Text(input + if (kb) "▌" else "")
                }
                if (gen) Button({ vm.stop() }) { Text("■") } else Button({ send() }, enabled = input.isNotBlank()) { Text("➤") }
            }
            if (kb) NeuralKeyboard({ input += it }, { input = input.dropLast(1) }, { send() }, { kb = false })
        } else Row(Modifier.fillMaxWidth().padding(10.dp, 6.dp).imePadding(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(input, { input = it }, Modifier.weight(1f), placeholder = { Text("Escribe aquí…") }, maxLines = 5)
            if (gen) Button({ vm.stop() }) { Text("■") } else Button({ send() }, enabled = input.isNotBlank()) { Text("➤") }
        }
    }
    if (history) AlertDialog(onDismissRequest = { history = false }, title = { Text("Historial") }, confirmButton = { TextButton({ history = false }) { Text("Cerrar") } }, text = {
        LazyColumn(Modifier.heightIn(max = 420.dp)) {
            if (convs.isEmpty()) item { Text("Sin conversaciones todavía.") }
            items(convs, key = { it.id }) { c ->
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    TextButton({ vm.openChat(c.id); history = false }, Modifier.weight(1f)) { Text(c.title, maxLines = 1) }
                    TextButton({ vm.deleteChat(c.id) }) { Text("🗑") }
                }
            }
        }
    })
    correcting?.let { m ->
        AlertDialog(onDismissRequest = { correcting = null }, title = { Text("Corregir respuesta") },
            text = { Column { Sub("Escribe la respuesta correcta (opcional). Se guarda como ejemplo para tu dataset."); AppField(corrText, { corrText = it }, "Respuesta correcta", singleLine = false) } },
            confirmButton = { TextButton({ vm.rate(m, -1, corrText); correcting = null }) { Text("Guardar") } }, dismissButton = { TextButton({ correcting = null }) { Text("Cancelar") } })
    }
}

// ---------------- Modelos ----------------
@Composable
fun ModelsScreen(vm: AppViewModel) {
    val ui = LocalUi.current
    val dev by vm.device.collectAsState(); val models by vm.models.collectAsState(); val loaded by vm.loadedModel.collectAsState(); val st by vm.engineState.collectAsState()
    val prof = Device.profile(dev, ui.s.perfMode)
    var del by remember { mutableStateOf<com.eisenku.neural.data.ModelEntry?>(null) }
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { u: Uri? -> u?.let { vm.importModel(it) } }
    LaunchedEffect(Unit) { vm.refresh() }
    Page {
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Tu dispositivo")
            Text("${dev.model} · ${dev.cores} núcleos · ${dev.abi}")
            Sub("RAM: ${Device.gb(dev.totalRam)} total · ${Device.gb(dev.availRam)} libre · Almacenamiento libre: ${Device.gb(dev.freeStorage)}")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Badge(prof.label, ui.primary); Badge("Máx. modelo ≈ ${Device.gb(Device.maxModelBytes(dev, prof))}", ui.secondary); Badge("Temp: ${dev.thermal}", ui.primary) }
            Sub(prof.note)
            Sub("Motor: ${engineLabel(st)} · contexto nativo 8192 tokens · solo CPU.")
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Modelos instalados")
            if (models.isEmpty()) Sub("Ninguno. Descarga un .gguf con tu navegador y pulsa Importar. Los modelos viven fuera del APK.")
            models.forEach { m ->
                val fit = Device.fit(m, dev, prof); val isLoaded = loaded?.id == m.id
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(ui.s.corner.dp / 2)).background(Color.Black.copy(alpha = .2f)).padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(m.name, fontWeight = FontWeight.Bold)
                    Sub("${m.arch} · ${m.params} · ${m.quant} · ${Device.gb(m.sizeBytes)} · ctx entrenado ${m.ctxTrain}")
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                        Badge(fit.label, when (fit) { Fit.OK -> ui.secondary; Fit.TIGHT -> Color(0xFFFFB454); Fit.TOO_BIG -> Color(0xFFFF5470) })
                        if (isLoaded) Badge("Cargado", ui.secondary)
                        if (!isLoaded) TextButton({ vm.loadModel(m) }) { Text("Cargar") } else TextButton({ vm.unloadModel() }) { Text("Descargar") }
                        TextButton({ del = m }) { Text("Eliminar") }
                    }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                NButton("＋ Importar .gguf") { pick.launch(arrayOf("*/*")) }
                NButton("⏱ Probar velocidad", outlined = true, enabled = loaded != null) { vm.bench() }
            }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Modelos recomendados (≈ tamaños Q4_K_M)")
            val rec = when (prof) {
                Profile.LOW -> listOf("Qwen2.5-0.5B-Instruct ≈ 0.4 GB", "Llama-3.2-1B-Instruct ≈ 0.8 GB")
                Profile.TABLET6 -> listOf("Qwen2.5-1.5B-Instruct ≈ 1.1 GB (general)", "Qwen2.5-Coder-1.5B-Instruct ≈ 1.1 GB (código y web)", "Llama-3.2-3B-Instruct ≈ 2 GB", "Gemma-2-2B-it ≈ 1.7 GB")
                Profile.PC16 -> listOf("Qwen2.5-7B-Instruct ≈ 4.7 GB", "Qwen2.5-Coder-7B-Instruct ≈ 4.7 GB", "Llama-3.1-8B-Instruct ≈ 4.9 GB")
            }
            rec.forEach { Text("• $it") }
            Sub("Busca el nombre + «GGUF» en Hugging Face (p. ej. repositorios de bartowski o unsloth) y elige el archivo Q4_K_M. Verifica la licencia de cada modelo.")
        }
    }
    del?.let { m -> Confirm("Eliminar modelo", "Se borrará ${m.name} del almacenamiento.", { vm.deleteModel(m); del = null }, { del = null }) }
}
