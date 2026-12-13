package com.eisenku.neural.ui

import android.graphics.BitmapFactory
import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.BlurredEdgeTreatment
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.isSpecified
import androidx.compose.ui.unit.sp
import com.eisenku.neural.data.Settings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

data class Palette(val id: String, val name: String, val bg: Color, val surface: Color, val primary: Color, val secondary: Color, val light: Boolean = false)

object Palettes {
    val all = listOf(
        Palette("eisenku", "EISENKU", Color(0xFF08080D), Color(0xFF14141C), Color(0xFFFF4FA3), Color(0xFF39FF88)),
        Palette("sakura", "Sakura", Color(0xFF140A10), Color(0xFF211019), Color(0xFFFF7EB6), Color(0xFFFFC2D9)),
        Palette("matrix", "Matrix", Color(0xFF020A04), Color(0xFF08160B), Color(0xFF00FF66), Color(0xFF00B8A9)),
        Palette("cyber", "Cyber", Color(0xFF0A0B1A), Color(0xFF14162B), Color(0xFF00E5FF), Color(0xFFFF2BD6)),
        Palette("sunset", "Atardecer", Color(0xFF140806), Color(0xFF22110C), Color(0xFFFF7A3D), Color(0xFFFFD23F)),
        Palette("midnight", "Medianoche", Color(0xFF070B18), Color(0xFF101830), Color(0xFF6C8CFF), Color(0xFFB48CFF)),
        Palette("amoled", "AMOLED", Color(0xFF000000), Color(0xFF0C0C0C), Color(0xFFFFFFFF), Color(0xFF9A9AA8)),
        Palette("light", "Claro", Color(0xFFF7F3F8), Color(0xFFFFFFFF), Color(0xFFD81B7A), Color(0xFF0E9F55), light = true)
    )
    fun get(id: String) = all.firstOrNull { it.id == id } ?: all[0]
}

val GRADIENTS: List<List<Color>> = listOf(
    listOf(Color(0xFF0B0B14), Color(0xFF2A0B25), Color(0xFF06241A)),
    listOf(Color(0xFF14001F), Color(0xFF4A0B3A), Color(0xFF0B0B14)),
    listOf(Color(0xFF00130A), Color(0xFF053B22), Color(0xFF0B0B14)),
    listOf(Color(0xFF05122A), Color(0xFF2B0B52), Color(0xFF000000)),
    listOf(Color(0xFF2A0A00), Color(0xFF5A1D0B), Color(0xFF0B0B14)),
    listOf(Color(0xFF0B0B14), Color(0xFF0B0B14), Color(0xFF1B1B26))
)

data class UiCtx(val s: Settings, val p: Palette, val primary: Color, val secondary: Color, val pad: Dp)
val LocalUi = staticCompositionLocalOf<UiCtx> { error("UiCtx no disponible") }

private fun fam(id: String) = when (id) { "sans" -> FontFamily.SansSerif; "serif" -> FontFamily.Serif; "mono" -> FontFamily.Monospace; "cursive" -> FontFamily.Cursive; else -> FontFamily.Default }
private fun TextStyle.sc(f: Float, ff: FontFamily) = copy(fontSize = fontSize * f, lineHeight = if (lineHeight.isSpecified) lineHeight * f else lineHeight, fontFamily = ff)

@Composable
fun NeuralTheme(s: Settings, content: @Composable () -> Unit) {
    val pal = Palettes.get(s.themeId)
    val primary = if (s.useCustomColors) Color(s.customPrimary) else pal.primary
    val secondary = if (s.useCustomColors) Color(s.customSecondary) else pal.secondary
    val txt = if (pal.light) Color(0xFF1A1A22) else Color(0xFFF2F2F7)
    val scheme = if (pal.light) lightColorScheme(primary = primary, secondary = secondary, tertiary = secondary, background = pal.bg, surface = pal.surface, onBackground = txt, onSurface = txt, onPrimary = Color.White, onSecondary = Color.White, outline = primary.copy(alpha = .4f))
    else darkColorScheme(primary = primary, secondary = secondary, tertiary = secondary, background = pal.bg, surface = pal.surface, onBackground = txt, onSurface = txt, onPrimary = Color.Black, onSecondary = Color.Black, outline = primary.copy(alpha = .4f), error = Color(0xFFFF5470))
    val ff = fam(s.fontFamily); val f = s.fontScale
    val t = Typography()
    val typo = Typography(
        displayLarge = t.displayLarge.sc(f, ff), displayMedium = t.displayMedium.sc(f, ff), displaySmall = t.displaySmall.sc(f, ff),
        headlineLarge = t.headlineLarge.sc(f, ff), headlineMedium = t.headlineMedium.sc(f, ff), headlineSmall = t.headlineSmall.sc(f, ff),
        titleLarge = t.titleLarge.sc(f, ff), titleMedium = t.titleMedium.sc(f, ff), titleSmall = t.titleSmall.sc(f, ff),
        bodyLarge = t.bodyLarge.sc(f, ff), bodyMedium = t.bodyMedium.sc(f, ff), bodySmall = t.bodySmall.sc(f, ff),
        labelLarge = t.labelLarge.sc(f, ff), labelMedium = t.labelMedium.sc(f, ff), labelSmall = t.labelSmall.sc(f, ff)
    )
    val c = s.corner.dp
    val shapes = Shapes(extraSmall = RoundedCornerShape(c / 3), small = RoundedCornerShape(c / 2), medium = RoundedCornerShape(c), large = RoundedCornerShape(c * 1.3f), extraLarge = RoundedCornerShape(c * 1.6f))
    val pad = when (s.density) { "compact" -> 9.dp; "comfortable" -> 17.dp; else -> 13.dp }
    CompositionLocalProvider(LocalUi provides UiCtx(s, pal, primary, secondary, pad)) {
        MaterialTheme(colorScheme = scheme, typography = typo, shapes = shapes, content = content)
    }
}

// ---------------- Fondos ----------------
@Composable
fun AppBackground(s: Settings) {
    val ui = LocalUi.current
    Box(Modifier.fillMaxSize().background(ui.p.bg)) {
        when (s.bgMode) {
            "gradient" -> Box(Modifier.fillMaxSize().background(Brush.linearGradient(GRADIENTS[s.bgGradient.coerceIn(0, GRADIENTS.lastIndex)])))
            "aurora" -> if (s.animations) AuroraAnimated(ui) else Canvas(Modifier.fillMaxSize()) { aurora(ui, .5f) }
            "grid" -> Canvas(Modifier.fillMaxSize()) {
                val step = 38.dp.toPx(); var x = 0f
                while (x < size.width) { drawLine(ui.primary.copy(alpha = .08f), Offset(x, 0f), Offset(x, size.height)); x += step }
                var y = 0f
                while (y < size.height) { drawLine(ui.primary.copy(alpha = .08f), Offset(0f, y), Offset(size.width, y)); y += step }
                drawRect(Brush.radialGradient(listOf(ui.secondary.copy(alpha = .14f), Color.Transparent), center = Offset(size.width * .8f, size.height * .1f), radius = size.maxDimension * .6f))
            }
            "image" -> ImageBg(s)
        }
    }
}

private fun DrawScope.aurora(ui: UiCtx, t: Float) {
    drawRect(Brush.radialGradient(listOf(ui.primary.copy(alpha = .30f), Color.Transparent), center = Offset(size.width * (.15f + .5f * t), size.height * .18f), radius = size.maxDimension * .62f))
    drawRect(Brush.radialGradient(listOf(ui.secondary.copy(alpha = .22f), Color.Transparent), center = Offset(size.width * (.85f - .5f * t), size.height * .85f), radius = size.maxDimension * .6f))
}

@Composable
private fun AuroraAnimated(ui: UiCtx) {
    val t by rememberInfiniteTransition(label = "aurora").animateFloat(0f, 1f, infiniteRepeatable(tween(16000, easing = LinearEasing), RepeatMode.Reverse), label = "t")
    Canvas(Modifier.fillMaxSize()) { aurora(ui, t) }
}

@Composable
private fun ImageBg(s: Settings) {
    val bmp by produceState<ImageBitmap?>(null, s.bgImagePath) {
        value = withContext(Dispatchers.IO) { runCatching { BitmapFactory.decodeFile(s.bgImagePath)?.asImageBitmap() }.getOrNull() }
    }
    bmp?.let {
        Image(it, null, Modifier.fillMaxSize().then(if (s.bgBlur > 0) Modifier.blur(s.bgBlur.dp, BlurredEdgeTreatment.Unbounded) else Modifier), contentScale = ContentScale.Crop)
    }
    Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = s.bgDim)))
}

// ---------------- Componentes ----------------
@Composable
fun GlassCard(modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) {
    val ui = LocalUi.current
    val shape = RoundedCornerShape(ui.s.corner.dp)
    var m = modifier.clip(shape).background(MaterialTheme.colorScheme.surface.copy(alpha = ui.s.glass)).border(1.dp, ui.primary.copy(alpha = .28f), shape)
    if (onClick != null) m = m.clickable(onClick = onClick)
    Column(m.padding(ui.pad), verticalArrangement = Arrangement.spacedBy(ui.pad / 2), content = content)
}

@Composable
fun Badge(text: String, color: Color) {
    Text(text, color = color, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.SemiBold,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(color.copy(alpha = .16f)).border(1.dp, color.copy(alpha = .5f), RoundedCornerShape(50)).padding(horizontal = 9.dp, vertical = 3.dp),
        maxLines = 1, overflow = TextOverflow.Ellipsis)
}

@Composable fun Title(text: String) { Text(text, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground) }
@Composable fun Sub(text: String, modifier: Modifier = Modifier) { Text(text, modifier, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurface.copy(alpha = .68f)) }

@Composable
fun NButton(text: String, modifier: Modifier = Modifier, enabled: Boolean = true, outlined: Boolean = false, onClick: () -> Unit) {
    if (outlined) OutlinedButton(onClick, modifier, enabled = enabled) { Text(text) } else Button(onClick, modifier, enabled = enabled) { Text(text) }
}

@Composable
fun SettingSlider(label: String, value: Float, range: ClosedFloatingPointRange<Float>, fmt: (Float) -> String, onChange: (Float) -> Unit) {
    Column {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) { Text(label, style = MaterialTheme.typography.bodyMedium); Text(fmt(value), color = LocalUi.current.primary, style = MaterialTheme.typography.bodyMedium) }
        Slider(value, onChange, valueRange = range)
    }
}

@Composable
fun ChipRow(options: List<Pair<String, String>>, selected: String, onSelect: (String) -> Unit) {
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        options.forEach { (id, label) -> FilterChip(selected == id, { onSelect(id) }, { Text(label) }) }
    }
}

@Composable
fun SwitchRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) { Text(label, Modifier.weight(1f)); Switch(checked, onChange) }
}

// ---------------- Mascota (personaje chibi de pelo rosa) ----------------
@Composable
fun Mascot(modifier: Modifier = Modifier, size: Dp = 96.dp, animate: Boolean = true) {
    val ui = LocalUi.current
    val inf = rememberInfiniteTransition(label = "mascot")
    val bob by inf.animateFloat(-0.012f, 0.012f, infiniteRepeatable(tween(1800, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "bob")
    val blink by inf.animateFloat(1f, 1f, infiniteRepeatable(keyframes { durationMillis = 3800; 1f at 0; 1f at 3500; 0.08f at 3620; 1f at 3740 }), label = "blink")
    val hair = Color(0xFFFF4FA3); val skin = Color(0xFFFFE3CF); val dark = Color(0xFF1A1020)
    Canvas(modifier.size(size)) {
        val w = this.size.width; val dy = if (animate) bob * w else 0f; val b = if (animate) blink else 1f
        drawCircle(hair, w * .47f, Offset(w * .5f, w * .47f + dy))
        drawCircle(hair, w * .13f, Offset(w * .10f, w * .74f + dy)); drawCircle(hair, w * .13f, Offset(w * .90f, w * .74f + dy))
        drawCircle(ui.secondary, w * .05f, Offset(w * .13f, w * .60f + dy)); drawCircle(ui.secondary, w * .05f, Offset(w * .87f, w * .60f + dy))
        drawOval(skin, Offset(w * .22f, w * .27f + dy), Size(w * .56f, w * .55f))
        drawArc(hair, 180f, 180f, true, Offset(w * .19f, w * .19f + dy), Size(w * .62f, w * .42f))
        val bangs = Path().apply { moveTo(w * .26f, w * .40f + dy); lineTo(w * .38f, w * .52f + dy); lineTo(w * .46f, w * .38f + dy); lineTo(w * .56f, w * .5f + dy); lineTo(w * .66f, w * .37f + dy); lineTo(w * .74f, w * .45f + dy); lineTo(w * .74f, w * .36f + dy); lineTo(w * .26f, w * .36f + dy); close() }
        drawPath(bangs, hair)
        for (cx in listOf(.36f, .57f)) {
            drawOval(dark, Offset(w * cx, w * (.55f + .06f * (1 - b)) + dy), Size(w * .08f, w * .13f * b))
            if (b > .5f) drawCircle(Color.White, w * .014f, Offset(w * (cx + .022f), w * .58f + dy))
        }
        drawOval(Color(0xFFFF8FB8).copy(alpha = .55f), Offset(w * .29f, w * .68f + dy), Size(w * .09f, w * .05f)); drawOval(Color(0xFFFF8FB8).copy(alpha = .55f), Offset(w * .62f, w * .68f + dy), Size(w * .09f, w * .05f))
        drawArc(Color(0xFFD94A7C), 20f, 140f, false, Offset(w * .45f, w * .66f + dy), Size(w * .1f, w * .07f), style = androidx.compose.ui.graphics.drawscope.Stroke(w * .014f))
    }
}
