package com.eisenku.neural.core

import android.app.ActivityManager
import android.content.Context
import android.os.BatteryManager
import android.os.Build
import android.os.Environment
import android.os.PowerManager
import android.os.StatFs
import com.eisenku.neural.data.ModelEntry

/** Perfiles de rendimiento: el MISMO software con distintos límites según el hardware. */
enum class Profile(val label: String, val ramFraction: Double, val note: String) {
    LOW("Básico (≈4 GB)", 0.30, "Modelos de hasta ~1B parámetros en Q4."),
    TABLET6("Tablet 6 GB", 0.42, "Modelos de 1B a 3B en Q4. Cierra otras apps al cargar."),
    PC16("PC 16 GB", 0.55, "Modelos de 7B–8B en Q4 y más contexto.")
}

enum class Fit(val label: String) { OK("Cabe bien"), TIGHT("Ajustado"), TOO_BIG("No cabe") }

data class DeviceInfo(
    val totalRam: Long, val availRam: Long, val freeStorage: Long, val cores: Int,
    val abi: String, val sdk: Int, val thermal: String, val battery: Int, val model: String
)

object Device {
    fun read(ctx: Context): DeviceInfo {
        val am = ctx.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val mi = ActivityManager.MemoryInfo().also { am.getMemoryInfo(it) }
        val pm = ctx.getSystemService(Context.POWER_SERVICE) as PowerManager
        val bm = ctx.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
        val thermal = when (pm.currentThermalStatus) {
            PowerManager.THERMAL_STATUS_NONE -> "Normal"
            PowerManager.THERMAL_STATUS_LIGHT -> "Ligero"
            PowerManager.THERMAL_STATUS_MODERATE -> "Moderado"
            PowerManager.THERMAL_STATUS_SEVERE -> "Severo"
            else -> "Crítico"
        }
        val st = StatFs(ctx.filesDir.path)
        return DeviceInfo(
            mi.totalMem, mi.availMem, st.availableBytes, Runtime.getRuntime().availableProcessors(),
            Build.SUPPORTED_ABIS.firstOrNull() ?: "?", Build.VERSION.SDK_INT, thermal,
            bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY), "${Build.MANUFACTURER} ${Build.MODEL}"
        )
    }

    fun profile(info: DeviceInfo, mode: String): Profile = when (mode) {
        "low" -> Profile.LOW
        "tablet6" -> Profile.TABLET6
        "pc16" -> Profile.PC16
        else -> {
            val gb = info.totalRam / 1_073_741_824.0
            if (gb < 5.0) Profile.LOW else if (gb < 10.0) Profile.TABLET6 else Profile.PC16
        }
    }

    fun maxModelBytes(info: DeviceInfo, p: Profile): Long = (info.totalRam * p.ramFraction).toLong()

    fun fit(m: ModelEntry, info: DeviceInfo, p: Profile): Fit {
        val max = maxModelBytes(info, p)
        return when {
            m.sizeBytes <= max && m.sizeBytes * 1.15 < info.availRam -> Fit.OK
            m.sizeBytes <= max * 1.25 -> Fit.TIGHT
            else -> Fit.TOO_BIG
        }
    }

    fun gb(b: Long) = "%.1f GB".format(b / 1_073_741_824.0)
}
