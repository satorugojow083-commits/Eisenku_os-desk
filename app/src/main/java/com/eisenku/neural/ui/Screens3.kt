package com.eisenku.neural.ui

import android.net.Uri
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.arm.aichat.isModelLoaded
import com.eisenku.neural.core.Device
import com.eisenku.neural.data.Project
import java.io.File
import java.text.DateFormat
import java.util.Date
import kotlinx.coroutines.launch

// ---------------- Laboratorio ----------------
@Composable
fun LabScreen(vm: AppViewModel, nav: (Screen) -> Unit) {
    val ui = LocalUi.current
    val proj by vm.currentProject.collectAsState(); val files by vm.files.collectAsState(); val open by vm.openFile.collectAsState(); val fileText by vm.fileText.collectAsState()
    val errors by vm.consoleErrors.collectAsState(); val alog by vm.agentLog.collectAsState(); val busy by vm.agentBusy.collectAsState(); val live by vm.agentStream.collectAsState()
    val st by vm.engineState.collectAsState()
    var edit by remember(open, fileText) { mutableStateOf(fileText) }
    var task by remember { mutableStateOf("") }; var preview by remember { mutableStateOf(false) }; var delAsk by remember { mutableStateOf(false) }
    var newName by remember { mutableStateOf<String?>(null) }; var hist by remember { mutableStateOf(false) }
    val export = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/zip")) { u: Uri? -> u?.let { vm.exportProject(it) } }
    Page {
        if (proj == null) {
            GlassCard(Modifier.fillMaxWidth()) { Title("Laboratorio de desarrollo"); Sub("Elige o crea un proyecto para empezar. Los archivos viven aislados dentro de la app."); NButton("Ir a Proyectos") { nav(Screen.PROJECTS) } }
            return@Page
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("🧪 ${proj!!.name}")
            Sub("Entorno aislado: la IA y tú solo escriben dentro de este proyecto; cada cambio guarda la versión anterior y queda registrado.")
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                files.forEach { f -> FilterChip(open == f, { vm.selectFile(f) }, { Text(f) }) }
                AssistChip({ newName = "" }, { Text("＋ archivo") })
            }
        }
        if (open != null) GlassCard(Modifier.fillMaxWidth()) {
            OutlinedTextField(edit, { edit = it }, Modifier.fillMaxWidth().heightIn(min = 220.dp, max = 420.dp), textStyle = TextStyle(fontFamily = FontFamily.Monospace))
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                NButton("Guardar") { vm.saveFile(open!!, edit) }
                NButton("▶ Vista previa", outlined = true) { vm.clearConsole(); vm.saveFile(open!!, edit); preview = true }
                NButton("Versiones", outlined = true) { hist = true }
                NButton("Eliminar", outlined = true) { delAsk = true }
                NButton("Exportar .zip", outlined = true) { export.launch("${proj!!.name}.zip") }
            }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("🤖 Agente de desarrollo")
            Sub("Planifica en subtareas, genera los archivos, los guarda en el proyecto y, si la vista previa da errores, los corrige. Solo proyectos web/juegos HTML5 se ejecutan (en un WebView sin red).")
            AppField(task, { task = it }, "Describe qué construir (p. ej. «juego de snake con puntuación»)", singleLine = false)
            NButton(if (busy) "Trabajando…" else "Generar con IA", enabled = !busy && st.isModelLoaded && task.isNotBlank()) { vm.runAgent(task) }
            if (!st.isModelLoaded) Sub("Carga un modelo en la sección Modelos (mejor uno de código, p. ej. Qwen2.5-Coder).")
            if (live.isNotBlank()) Sub("… $live")
            alog.forEach { Text(it, style = MaterialTheme.typography.bodySmall) }
            if (errors.isNotEmpty()) {
                Text("Errores de la última ejecución:", color = Color(0xFFFF5470), fontWeight = FontWeight.Bold)
                errors.forEach { Text("• $it", style = MaterialTheme.typography.bodySmall) }
                NButton("🛠 Corregir con IA", enabled = !busy && st.isModelLoaded) { vm.runAgent("", fix = true) }
            }
        }
    }
    if (delAsk && open != null) Confirm("Eliminar archivo", "Se eliminará $open (se conserva una copia en el historial).", { vm.deleteFile(open!!); delAsk = false }, { delAsk = false })
    newName?.let { n -> AlertDialog(onDismissRequest = { newName = null }, title = { Text("Nuevo archivo") }, text = { AppField(n, { newName = it }, "Ruta, p. ej. app.js") },
        confirmButton = { TextButton({ vm.saveFile(n, ""); newName = null }, enabled = n.isNotBlank()) { Text("Crear") } }, dismissButton = { TextButton({ newName = null }) { Text("Cancelar") } }) }
    if (hist && open != null && proj != null) {
        val snaps = remember(open, hist) { vm.sandbox.history(proj!!.id, open!!) }
        AlertDialog(onDismissRequest = { hist = false }, title = { Text("Versiones anteriores") }, confirmButton = { TextButton({ hist = false }) { Text("Cerrar") } }, text = {
            Column(Modifier.heightIn(max = 380.dp).verticalScroll(rememberScrollState())) {
                if (snaps.isEmpty()) Text("Sin versiones anteriores.")
                snaps.forEach { f: File -> val ts = f.name.substringBefore("__").toLongOrNull() ?: 0L
                    Row(verticalAlignment = Alignment.CenterVertically) { Text(DateFormat.getDateTimeInstance().format(Date(ts)) + if (f.name.endsWith(".deleted")) " (borrado)" else "", Modifier.weight(1f)); TextButton({ vm.restoreVersion(open!!, f); hist = false }) { Text("Restaurar") } } }
            }
        })
    }
    if (preview) PreviewDialog(vm) { preview = false }
}

@Composable
private fun PreviewDialog(vm: AppViewModel, onClose: () -> Unit) {
    val html by produceState<String?>(null) { value = vm.previewHtml() }
    Dialog(onDismissRequest = onClose, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Column(Modifier.fillMaxSize().background(Color.Black).safeDrawingPadding()) {
            Row(Modifier.fillMaxWidth().padding(8.dp), verticalAlignment = Alignment.CenterVertically) { Text("Vista previa aislada (sin red)", Modifier.weight(1f), color = Color.White); Button(onClose) { Text("Cerrar") } }
            if (html == null) Text("Este proyecto no tiene index.html", color = Color.White, modifier = Modifier.padding(16.dp))
            else AndroidView(modifier = Modifier.fillMaxSize(), factory = { c ->
                WebView(c).apply {
                    layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                    settings.javaScriptEnabled = true; settings.domStorageEnabled = true
                    settings.allowFileAccess = false; settings.allowContentAccess = false; settings.blockNetworkLoads = true
                    webViewClient = object : WebViewClient() { override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = true }
                    webChromeClient = object : WebChromeClient() {
                        override fun onConsoleMessage(m: ConsoleMessage): Boolean { if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) vm.consoleError("${m.message()} (línea ${m.lineNumber()})"); return true }
                    }
                    setBackgroundColor(android.graphics.Color.BLACK)
                    loadDataWithBaseURL("https://sandbox.invalid/", html!!, "text/html", "utf-8", null)
                }
            })
        }
    }
}

// ---------------- Proyectos ----------------
@Composable
fun ProjectsScreen(vm: AppViewModel, nav: (Screen) -> Unit) {
    val ui = LocalUi.current
    val projects by vm.projects.collectAsState(); val logs by vm.logs.collectAsState()
    var name by remember { mutableStateOf("") }; var del by remember { mutableStateOf<Project?>(null) }
    LaunchedEffect(Unit) { vm.refresh() }
    Page {
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Proyectos"); Sub("Cada proyecto es una carpeta aislada con historial de versiones. Puedes exportarlo como .zip desde el Laboratorio para continuarlo en otro dispositivo (la misma app en PC).")
            AppField(name, { name = it }, "Nombre del proyecto"); NButton("Crear proyecto", enabled = name.isNotBlank()) { vm.createProject(name); name = ""; nav(Screen.LAB) }
        }
        projects.forEach { p ->
            GlassCard(Modifier.fillMaxWidth()) {
                Text(p.name, fontWeight = FontWeight.Bold); Sub(DateFormat.getDateTimeInstance().format(Date(p.created)))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { NButton("Abrir") { vm.openProject(p); nav(Screen.LAB) }; NButton("Eliminar", outlined = true) { del = p } }
            }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Registro de operaciones")
            logs.take(30).forEach { Text("${DateFormat.getTimeInstance().format(Date(it.ts))} · ${it.actor} · ${it.action}", fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodySmall); if (it.detail.isNotBlank()) Sub(it.detail) }
        }
    }
    del?.let { p -> Confirm("Eliminar proyecto", "Se borrarán todos los archivos y versiones de «${p.name}». No se puede deshacer.", { vm.deleteProject(p); del = null }, { del = null }) }
}

// ---------------- Personalizar ----------------
@Composable
fun SettingsScreen(vm: AppViewModel) {
    val ui = LocalUi.current; val s = ui.s
    val pickBg = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { u: Uri? -> u?.let { vm.setBackgroundImage(it) } }
    var kbTest by remember { mutableStateOf("") }; var kbShow by remember { mutableStateOf(false) }
    fun hue(c: Int): Float { val h = FloatArray(3); android.graphics.Color.colorToHSV(c, h); return h[0] }
    fun fromHue(h: Float) = android.graphics.Color.HSVToColor(floatArrayOf(h, 0.85f, 1f))
    Page {
        GlassCard(Modifier.fillMaxWidth()) {
            Title("🎨 Tema")
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Palettes.all.forEach { p ->
                    Column(Modifier.clip(RoundedCornerShape(12.dp)).border(2.dp, if (s.themeId == p.id && !s.useCustomColors) ui.primary else Color.Transparent, RoundedCornerShape(12.dp)).clickable { vm.set { it.copy(themeId = p.id, useCustomColors = false) } }.padding(8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Row { Box(Modifier.size(24.dp).background(p.bg)); Box(Modifier.size(24.dp).background(p.primary)); Box(Modifier.size(24.dp).background(p.secondary)) }
                        Text(p.name, style = MaterialTheme.typography.labelSmall)
                    }
                }
            }
            SwitchRow("Colores personalizados", s.useCustomColors) { v -> vm.set { it.copy(useCustomColors = v) } }
            if (s.useCustomColors) {
                SettingSlider("Color principal (matiz)", hue(s.customPrimary), 0f..360f, { "${it.toInt()}°" }) { v -> vm.set { it.copy(customPrimary = fromHue(v)) } }
                SettingSlider("Color secundario (matiz)", hue(s.customSecondary), 0f..360f, { "${it.toInt()}°" }) { v -> vm.set { it.copy(customSecondary = fromHue(v)) } }
            }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("🖼 Fondo")
            ChipRow(listOf("solid" to "Sólido", "gradient" to "Degradado", "aurora" to "Aurora", "grid" to "Cuadrícula", "image" to "Mi imagen"), s.bgMode) { m -> vm.set { it.copy(bgMode = m) } }
            if (s.bgMode == "gradient") Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                GRADIENTS.forEachIndexed { i, g -> Box(Modifier.size(54.dp).clip(RoundedCornerShape(10.dp)).background(androidx.compose.ui.graphics.Brush.linearGradient(g)).border(2.dp, if (s.bgGradient == i) ui.primary else Color.Transparent, RoundedCornerShape(10.dp)).clickable { vm.set { it.copy(bgGradient = i) } }) }
            }
            if (s.bgMode == "image") {
                NButton("Elegir imagen de la galería") { pickBg.launch(arrayOf("image/*")) }
                SettingSlider("Oscurecer", s.bgDim, 0f..0.9f, { "${(it * 100).toInt()}%" }) { v -> vm.set { it.copy(bgDim = v) } }
                SettingSlider("Desenfoque", s.bgBlur.toFloat(), 0f..30f, { "${it.toInt()} dp" }) { v -> vm.set { it.copy(bgBlur = v.toInt()) } }
            }
            SwitchRow("Animaciones", s.animations) { v -> vm.set { it.copy(animations = v) } }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("🪟 Tarjetas y formas")
            SettingSlider("Transparencia de tarjetas", s.glass, 0.3f..1f, { "${(it * 100).toInt()}%" }) { v -> vm.set { it.copy(glass = v) } }
            SettingSlider("Redondeo", s.corner.toFloat(), 0f..32f, { "${it.toInt()} dp" }) { v -> vm.set { it.copy(corner = v.toInt()) } }
            Text("Densidad"); ChipRow(listOf("compact" to "Compacta", "normal" to "Normal", "comfortable" to "Amplia"), s.density) { d -> vm.set { it.copy(density = d) } }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("🔤 Tipografía")
            SettingSlider("Tamaño de texto", s.fontScale, 0.8f..1.5f, { "${(it * 100).toInt()}%" }) { v -> vm.set { it.copy(fontScale = v) } }
            ChipRow(listOf("default" to "Sistema", "sans" to "Sans", "serif" to "Serif", "mono" to "Mono", "cursive" to "Cursiva"), s.fontFamily) { f -> vm.set { it.copy(fontFamily = f) } }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("⌨ Teclado")
            Sub("El teclado propio se usa en el chat y edita al final del texto. El del sistema permite voz, autocorrección y cursor libre.")
            ChipRow(listOf("custom" to "Teclado EISENKU", "system" to "Teclado del sistema"), s.kbMode) { m -> vm.set { it.copy(kbMode = m) } }
            ChipRow(listOf("flat" to "Plano", "rounded" to "Redondo", "outlined" to "Contorno", "neon" to "Neón"), s.kbStyle) { m -> vm.set { it.copy(kbStyle = m) } }
            SettingSlider("Altura de teclas", s.kbHeight.toFloat(), 36f..64f, { "${it.toInt()} dp" }) { v -> vm.set { it.copy(kbHeight = v.toInt()) } }
            SettingSlider("Opacidad del teclado", s.kbOpacity, 0.4f..1f, { "${(it * 100).toInt()}%" }) { v -> vm.set { it.copy(kbOpacity = v) } }
            SwitchRow("Vibración al teclear", s.kbHaptic) { v -> vm.set { it.copy(kbHaptic = v) } }
            SwitchRow("Fila de números", s.kbNumberRow) { v -> vm.set { it.copy(kbNumberRow = v) } }
            SwitchRow("Color de teclas propio", s.kbKeyColor != 0) { v -> vm.set { it.copy(kbKeyColor = if (v) fromHue(hue(it.customSecondary)) else 0) } }
            if (s.kbKeyColor != 0) SettingSlider("Matiz de teclas", hue(s.kbKeyColor), 0f..360f, { "${it.toInt()}°" }) { v -> vm.set { it.copy(kbKeyColor = fromHue(v)) } }
            NButton(if (kbShow) "Ocultar prueba" else "Probar teclado", outlined = true) { kbShow = !kbShow }
            if (kbShow) { Text(kbTest.ifEmpty { "Escribe para probar…" }); NeuralKeyboard({ kbTest += it }, { kbTest = kbTest.dropLast(1) }, { kbTest += "\n" }, { kbShow = false }) }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("👤 Identidad")
            AppField(s.userName, { v -> vm.set { it.copy(userName = v.take(30)) } }, "Tu nombre")
            SwitchRow("Mostrar personaje (mascota)", s.showMascot) { v -> vm.set { it.copy(showMascot = v) } }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("🧠 Comportamiento de la IA")
            Text("Perfil de rendimiento"); ChipRow(listOf("auto" to "Automático", "low" to "Básico 4 GB", "tablet6" to "Tablet 6 GB", "pc16" to "PC 16 GB"), s.perfMode) { m -> vm.set { it.copy(perfMode = m) } }
            SettingSlider("Longitud máxima de respuesta", s.predictLength.toFloat(), 64f..2048f, { "${it.toInt()} tokens" }) { v -> vm.set { it.copy(predictLength = v.toInt()) } }
            SwitchRow("Usar biblioteca (RAG)", s.useRag) { v -> vm.set { it.copy(useRag = v) } }
            SettingSlider("Fragmentos por respuesta", s.ragTopK.toFloat(), 1f..8f, { "${it.toInt()}" }) { v -> vm.set { it.copy(ragTopK = v.toInt()) } }
            SwitchRow("Usar memoria", s.useMemory) { v -> vm.set { it.copy(useMemory = v) } }
            SwitchRow("Cargar el último modelo al abrir", s.autoLoadModel) { v -> vm.set { it.copy(autoLoadModel = v) } }
            AppField(s.systemPrompt, { v -> vm.set { it.copy(systemPrompt = v) } }, "Prompt de sistema (personalidad)", singleLine = false)
            Sub("El prompt de sistema se aplica al cargar el modelo o al pulsar «Aplicar memoria».")
        }
        NButton("Restablecer apariencia", outlined = true) { vm.set { it.copy(themeId = "eisenku", useCustomColors = false, bgMode = "aurora", bgDim = 0.45f, bgBlur = 0, glass = 0.82f, corner = 18, fontScale = 1f, fontFamily = "default", density = "normal", animations = true, kbStyle = "rounded", kbHeight = 48, kbKeyColor = 0) } }
    }
}

// ---------------- Diagnóstico ----------------
@Composable
fun DiagScreen(vm: AppViewModel) {
    val ui = LocalUi.current
    val dev by vm.device.collectAsState(); val st by vm.engineState.collectAsState(); val logs by vm.logs.collectAsState()
    val docs by vm.docTotal.collectAsState(); val chunks by vm.chunkCount.collectAsState(); val models by vm.models.collectAsState()
    var results by remember { mutableStateOf<List<String>>(emptyList()) }; var running by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) { vm.refresh() }
    Page {
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Sistema")
            Text("${dev.model} · Android API ${dev.sdk} · ${dev.abi} · ${dev.cores} núcleos")
            Text("RAM ${Device.gb(dev.availRam)} libres de ${Device.gb(dev.totalRam)} · Disco libre ${Device.gb(dev.freeStorage)}")
            Text("Temperatura: ${dev.thermal} · Batería: ${dev.battery}%")
            Text("Motor: ${engineLabel(st)}")
            Text("Datos: $docs documentos · $chunks fragmentos · ${models.size} modelos")
            NButton("Actualizar", outlined = true) { vm.refresh() }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Autodiagnóstico")
            Sub("Comprueba base de datos, búsqueda, sandbox, calculadora y motor. No requiere modelo.")
            NButton(if (running) "Ejecutando…" else "Ejecutar pruebas", enabled = !running) { running = true; scope.launchSelfTest(vm) { results = it; running = false } }
            results.forEach { Text(it) }
        }
        GlassCard(Modifier.fillMaxWidth()) {
            Title("Registro")
            logs.take(60).forEach { Text("${DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.MEDIUM).format(Date(it.ts))} · ${it.actor} · ${it.action}", style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold); if (it.detail.isNotBlank()) Sub(it.detail) }
        }
    }
}

private fun kotlinx.coroutines.CoroutineScope.launchSelfTest(vm: AppViewModel, done: (List<String>) -> Unit) { launch { done(vm.selfTest()) } }
