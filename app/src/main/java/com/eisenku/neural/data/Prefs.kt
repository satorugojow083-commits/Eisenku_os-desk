package com.eisenku.neural.data

import android.content.Context
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.store by preferencesDataStore("neural_settings")

/** Todas las opciones de personalización y de rendimiento de la app. */
data class Settings(
    // Apariencia
    val themeId: String = "eisenku",
    val useCustomColors: Boolean = false,
    val customPrimary: Int = 0xFFFF4FA3.toInt(),
    val customSecondary: Int = 0xFF39FF88.toInt(),
    val bgMode: String = "aurora",        // solid | gradient | aurora | grid | image
    val bgGradient: Int = 0,
    val bgImagePath: String = "",
    val bgDim: Float = 0.45f,
    val bgBlur: Int = 0,
    val glass: Float = 0.82f,             // opacidad de las tarjetas
    val corner: Int = 18,
    val fontScale: Float = 1.0f,
    val fontFamily: String = "default",   // default | sans | serif | mono | cursive
    val density: String = "normal",       // compact | normal | comfortable
    val animations: Boolean = true,
    val showMascot: Boolean = true,
    val userName: String = "Eisen",
    // Teclado propio
    val kbMode: String = "custom",        // system | custom
    val kbHeight: Int = 48,
    val kbStyle: String = "rounded",      // flat | rounded | outlined | neon
    val kbHaptic: Boolean = true,
    val kbNumberRow: Boolean = true,
    val kbOpacity: Float = 0.92f,
    val kbKeyColor: Int = 0,              // 0 = usar el color del tema
    // IA
    val perfMode: String = "auto",        // auto | low | tablet6 | pc16
    val predictLength: Int = 512,
    val systemPrompt: String = "Eres EISENKU NEURAL, un asistente local, claro y directo. Responde en español. Si no sabes algo, dilo.",
    val useRag: Boolean = true,
    val ragTopK: Int = 4,
    val useMemory: Boolean = true,
    val autoLoadModel: Boolean = false,
    val activeModelId: Long = -1L
)

object Prefs {
    private val S = { n: String -> stringPreferencesKey(n) }
    private val I = { n: String -> intPreferencesKey(n) }
    private val F = { n: String -> floatPreferencesKey(n) }
    private val B = { n: String -> booleanPreferencesKey(n) }
    private val L = { n: String -> longPreferencesKey(n) }

    fun flow(c: Context): Flow<Settings> = c.store.data.map { p -> read(p) }

    private fun read(p: Preferences): Settings {
        val d = Settings()
        return Settings(
            p[S("themeId")] ?: d.themeId, p[B("useCustomColors")] ?: d.useCustomColors, p[I("customPrimary")] ?: d.customPrimary, p[I("customSecondary")] ?: d.customSecondary,
            p[S("bgMode")] ?: d.bgMode, p[I("bgGradient")] ?: d.bgGradient, p[S("bgImagePath")] ?: d.bgImagePath, p[F("bgDim")] ?: d.bgDim, p[I("bgBlur")] ?: d.bgBlur,
            p[F("glass")] ?: d.glass, p[I("corner")] ?: d.corner, p[F("fontScale")] ?: d.fontScale, p[S("fontFamily")] ?: d.fontFamily, p[S("density")] ?: d.density,
            p[B("animations")] ?: d.animations, p[B("showMascot")] ?: d.showMascot, p[S("userName")] ?: d.userName,
            p[S("kbMode")] ?: d.kbMode, p[I("kbHeight")] ?: d.kbHeight, p[S("kbStyle")] ?: d.kbStyle, p[B("kbHaptic")] ?: d.kbHaptic, p[B("kbNumberRow")] ?: d.kbNumberRow,
            p[F("kbOpacity")] ?: d.kbOpacity, p[I("kbKeyColor")] ?: d.kbKeyColor,
            p[S("perfMode")] ?: d.perfMode, p[I("predictLength")] ?: d.predictLength, p[S("systemPrompt")] ?: d.systemPrompt, p[B("useRag")] ?: d.useRag,
            p[I("ragTopK")] ?: d.ragTopK, p[B("useMemory")] ?: d.useMemory, p[B("autoLoadModel")] ?: d.autoLoadModel, p[L("activeModelId")] ?: d.activeModelId
        )
    }

    suspend fun update(c: Context, change: (Settings) -> Settings) {
        c.store.edit { p ->
            val s = change(read(p))
            p[S("themeId")] = s.themeId; p[B("useCustomColors")] = s.useCustomColors; p[I("customPrimary")] = s.customPrimary; p[I("customSecondary")] = s.customSecondary
            p[S("bgMode")] = s.bgMode; p[I("bgGradient")] = s.bgGradient; p[S("bgImagePath")] = s.bgImagePath; p[F("bgDim")] = s.bgDim; p[I("bgBlur")] = s.bgBlur
            p[F("glass")] = s.glass; p[I("corner")] = s.corner; p[F("fontScale")] = s.fontScale; p[S("fontFamily")] = s.fontFamily; p[S("density")] = s.density
            p[B("animations")] = s.animations; p[B("showMascot")] = s.showMascot; p[S("userName")] = s.userName
            p[S("kbMode")] = s.kbMode; p[I("kbHeight")] = s.kbHeight; p[S("kbStyle")] = s.kbStyle; p[B("kbHaptic")] = s.kbHaptic; p[B("kbNumberRow")] = s.kbNumberRow
            p[F("kbOpacity")] = s.kbOpacity; p[I("kbKeyColor")] = s.kbKeyColor
            p[S("perfMode")] = s.perfMode; p[I("predictLength")] = s.predictLength; p[S("systemPrompt")] = s.systemPrompt; p[B("useRag")] = s.useRag
            p[I("ragTopK")] = s.ragTopK; p[B("useMemory")] = s.useMemory; p[B("autoLoadModel")] = s.autoLoadModel; p[L("activeModelId")] = s.activeModelId
        }
    }
}
