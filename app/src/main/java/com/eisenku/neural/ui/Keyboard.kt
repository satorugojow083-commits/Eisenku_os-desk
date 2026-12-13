package com.eisenku.neural.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Teclado propio personalizable (estilo, altura, color, háptica, fila numérica). Edita al final del texto. */
@Composable
fun NeuralKeyboard(onText: (String) -> Unit, onBackspace: () -> Unit, onEnter: () -> Unit, onHide: () -> Unit, modifier: Modifier = Modifier) {
    val ui = LocalUi.current; val s = ui.s; val haptic = LocalHapticFeedback.current
    var symbols by remember { mutableStateOf(false) }
    var shift by remember { mutableIntStateOf(0) }
    val color = if (s.kbKeyColor != 0) Color(s.kbKeyColor) else ui.primary
    val h = s.kbHeight.dp; val st = s.kbStyle
    fun buzz() { if (s.kbHaptic) haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove) }
    fun type(c: String) { buzz(); onText(if (shift > 0) c.uppercase() else c); if (shift == 1) shift = 0 }

    Column(modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surface.copy(alpha = s.kbOpacity)).padding(6.dp).navigationBarsPadding(), verticalArrangement = Arrangement.spacedBy(5.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
            if (!symbols) "áéíóúüñ¿¡".forEach { Key(it.toString(), 1f, h * .8f, st, ui.secondary) { type(it.toString()) } }
            else Spacer(Modifier.weight(1f))
            Key("⌄", 1f, h * .8f, st, color) { buzz(); onHide() }
        }
        if (symbols) {
            listOf("1234567890", "@#$%&-+()/", "*\"':;!?_=\\").forEach { r -> Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) { r.forEach { Key(it.toString(), 1f, h, st, color) { type(it.toString()) } } } }
        } else {
            if (s.kbNumberRow) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) { "1234567890".forEach { Key(it.toString(), 1f, h * .85f, st, color) { type(it.toString()) } } }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) { "qwertyuiop".forEach { Key(if (shift > 0) it.uppercase() else it.toString(), 1f, h, st, color) { type(it.toString()) } } }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) { "asdfghjklñ".forEach { Key(if (shift > 0) it.uppercase() else it.toString(), 1f, h, st, color) { type(it.toString()) } } }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                Key(if (shift == 2) "⇪" else "⇧", 1.5f, h, st, if (shift > 0) ui.secondary else color) { buzz(); shift = if (shift == 0) 1 else if (shift == 1) 2 else 0 }
                "zxcvbnm".forEach { Key(if (shift > 0) it.uppercase() else it.toString(), 1f, h, st, color) { type(it.toString()) } }
                Key("⌫", 1.5f, h, st, color, repeat = true) { buzz(); onBackspace() }
            }
        }
        if (symbols) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) { Key("⌫", 1f, h, st, color, repeat = true) { buzz(); onBackspace() } }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
            Key(if (symbols) "ABC" else "?123", 1.5f, h, st, color) { buzz(); symbols = !symbols }
            Key(",", 1f, h, st, color) { type(",") }
            Key("espacio", 4.5f, h, st, color) { buzz(); onText(" ") }
            Key(".", 1f, h, st, color) { type(".") }
            Key("↵", 1.5f, h, st, ui.secondary) { buzz(); onEnter() }
        }
    }
}

@Composable
private fun RowScope.Key(label: String, w: Float, h: Dp, style: String, color: Color, repeat: Boolean = false, onTap: () -> Unit) {
    val corner = LocalUi.current.s.corner.dp.coerceAtMost(14.dp)
    val shape = if (style == "flat") RoundedCornerShape(3.dp) else RoundedCornerShape(corner)
    val tap by rememberUpdatedState(onTap)
    val scope = rememberCoroutineScope()
    var m = Modifier.weight(w).height(h).clip(shape)
    m = when (style) {
        "outlined" -> m.border(1.dp, color.copy(alpha = .7f), shape)
        "neon" -> m.background(Color.Black.copy(alpha = .5f)).border(1.5.dp, color, shape)
        else -> m.background(color.copy(alpha = .16f))
    }
    Box(m.pointerInput(Unit) {
        detectTapGestures(onPress = {
            tap()
            if (repeat) { val j = scope.launch { delay(400); while (true) { tap(); delay(45) } }; tryAwaitRelease(); j.cancel() } else tryAwaitRelease()
        })
    }, contentAlignment = Alignment.Center) {
        Text(label, color = if (style == "neon") color else MaterialTheme.colorScheme.onSurface, fontSize = if (label.length > 2) 13.sp else 18.sp, fontWeight = FontWeight.Medium)
    }
}
