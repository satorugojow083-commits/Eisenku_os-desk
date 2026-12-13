package com.eisenku.neural.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.arm.aichat.InferenceEngine
import kotlinx.coroutines.launch

enum class Screen(val label: String, val icon: String) {
    HOME("Inicio", "🏠"), CHAT("Conversación", "💬"), MODELS("Modelos", "🧠"), LIBRARY("Biblioteca", "📚"), TRAINING("Entrenamiento", "🎓"),
    TOOLS("Herramientas", "🧰"), LAB("Laboratorio", "🧪"), PROJECTS("Proyectos", "📁"), MEMORY("Memoria", "💾"), SETTINGS("Personalizar", "🎨"), DIAG("Diagnóstico", "🩺")
}

fun engineLabel(s: InferenceEngine.State) = when (s) {
    is InferenceEngine.State.ModelReady -> "Modelo listo"
    is InferenceEngine.State.Generating -> "Generando…"
    is InferenceEngine.State.LoadingModel -> "Cargando modelo…"
    is InferenceEngine.State.Initialized -> "Motor listo · sin modelo"
    is InferenceEngine.State.Error -> "Error del motor"
    is InferenceEngine.State.Uninitialized, is InferenceEngine.State.Initializing -> "Iniciando motor…"
    else -> "Procesando…"
}

@Composable
fun AppRoot(vm: AppViewModel) {
    val s by vm.settings.collectAsState()
    NeuralTheme(s) {
        Box(Modifier.fillMaxSize()) {
            AppBackground(s)
            Shell(vm)
        }
    }
}

@Composable
private fun Shell(vm: AppViewModel) {
    val ui = LocalUi.current
    var screen by remember { mutableStateOf(Screen.HOME) }
    val toast by vm.toast.collectAsState()
    val busy by vm.busyLabel.collectAsState()
    val prog by vm.progress.collectAsState()
    val snack = remember { SnackbarHostState() }
    val drawer = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    LaunchedEffect(toast) { toast?.let { snack.showSnackbar(it); vm.toast.value = null } }
    BackHandler(screen != Screen.HOME) { screen = Screen.HOME }

    @Composable fun Body() {
        Column(Modifier.fillMaxSize()) {
            busy?.let { b -> GlassCard(Modifier.fillMaxWidth().padding(12.dp, 8.dp)) { Text(b, fontWeight = FontWeight.SemiBold); prog?.let { LinearProgressIndicator(progress = { it }, Modifier.fillMaxWidth()) } ?: LinearProgressIndicator(Modifier.fillMaxWidth()) } }
            Box(Modifier.weight(1f)) {
                when (screen) {
                    Screen.HOME -> HomeScreen(vm) { screen = it }
                    Screen.CHAT -> ChatScreen(vm)
                    Screen.MODELS -> ModelsScreen(vm)
                    Screen.LIBRARY -> LibraryScreen(vm)
                    Screen.TRAINING -> TrainingScreen(vm)
                    Screen.TOOLS -> ToolsScreen(vm)
                    Screen.LAB -> LabScreen(vm) { screen = it }
                    Screen.PROJECTS -> ProjectsScreen(vm) { screen = it }
                    Screen.MEMORY -> MemoryScreen(vm)
                    Screen.SETTINGS -> SettingsScreen(vm)
                    Screen.DIAG -> DiagScreen(vm)
                }
            }
        }
    }

    @Composable fun Menu(onPick: (Screen) -> Unit) {
        Column(Modifier.verticalScroll(rememberScrollState()).padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (ui.s.showMascot) Mascot(size = 44.dp, animate = ui.s.animations)
                Column { Text("EISENKU NEURAL", fontWeight = FontWeight.Bold, color = ui.primary); Sub("Innova. Explora. Crea.") }
            }
            Spacer(Modifier.height(8.dp))
            Screen.entries.forEach { sc ->
                val sel = sc == screen
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(ui.s.corner.dp / 1.5f)).background(if (sel) ui.primary.copy(alpha = .22f) else Color.Transparent).clickable { onPick(sc) }.padding(12.dp, 10.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(sc.icon); Text(sc.label, fontWeight = if (sel) FontWeight.Bold else FontWeight.Normal, color = if (sel) ui.primary else MaterialTheme.colorScheme.onSurface)
                }
            }
        }
    }

    BoxWithConstraints(Modifier.fillMaxSize().safeDrawingPadding()) {
        val wide = maxWidth >= 840.dp
        Scaffold(containerColor = Color.Transparent, snackbarHost = { SnackbarHost(snack) }) { pad ->
            if (wide) {
                Row(Modifier.fillMaxSize().padding(pad)) {
                    Box(Modifier.width(230.dp).fillMaxHeight().background(MaterialTheme.colorScheme.surface.copy(alpha = ui.s.glass))) { Menu { screen = it } }
                    Box(Modifier.weight(1f)) { Body() }
                }
            } else {
                ModalNavigationDrawer(drawerState = drawer, drawerContent = { ModalDrawerSheet { Menu { screen = it; scope.launch { drawer.close() } } } }) {
                    Column(Modifier.fillMaxSize().padding(pad)) {
                        Row(Modifier.fillMaxWidth().padding(8.dp, 4.dp), verticalAlignment = Alignment.CenterVertically) {
                            TextButton({ scope.launch { drawer.open() } }) { Text("☰  ${screen.icon} ${screen.label}", style = MaterialTheme.typography.titleMedium) }
                        }
                        Box(Modifier.weight(1f)) { Body() }
                    }
                }
            }
        }
    }
}
