# EISENKU NEURAL 1.0 — IA local para Android
*Innova. Explora. Crea.* · EISENKU Technology

App Android nativa (Kotlin + Jetpack Compose + SQLite) con el motor **llama.cpp** integrado para ejecutar modelos **GGUF cuantizados** 100 % offline. La app **no pide permiso de Internet**.

## ⚠️ Estado real (léelo primero)
| Parte | Estado |
|---|---|
| Lógica pura (buscador, fragmentador, calculadora, sandbox de rutas, parser de archivos de la IA, dataset) | ✅ **Compilada y probada**: 11/11 pruebas JUnit-equivalentes pasaron en una JVM con Kotlin 2.3.0 |
| Capa Android/Compose, base de datos, gestor de modelos, importadores, motor nativo | ⚠️ **Escrita pero NO compilada**: el entorno donde se construyó no tiene Android SDK y bloquea Maven/Google. Puede requerir correcciones menores en la primera compilación |
| **APK** | ❌ **No existe todavía.** Se genera con el paso «Compilar» de abajo (≈10 min en un PC) |

## Compilar el APK sin PC (GitHub Actions, gratis)
1. Crea un repositorio en github.com y sube **todo el contenido** de esta carpeta (incluida `.github/`).
2. Pestaña **Actions → Compilar APK → Run workflow** (también corre solo al subir).
3. Al terminar (~15–25 min), descarga el artefacto **EISENKU-NEURAL-apk** (contiene `app-debug.apk`). Si falla, copia el error y corrígelo.

## Compilar el APK (PC con Windows/Mac/Linux)
1. Instala **Android Studio** (última versión estable). Abre esta carpeta (`EisenkuNeural`).
2. En *SDK Manager → SDK Tools* instala: **Android SDK Platform 36**, **NDK 29.0.13113456** y **CMake 3.31.6**. (Android Studio también te lo ofrece al sincronizar.)
3. Si `llama.cpp/` no está en la carpeta: ejecuta `scripts/fetch_llama_cpp.sh` (commit fijado 2fff9e6).
4. *Build → Build APK(s)* o en terminal: `./gradlew assembleDebug`
5. El APK queda en `app/build/outputs/apk/debug/app-debug.apk`. Cópialo a la tablet e instálalo (permite «instalar apps desconocidas»).
Tiempo de la primera compilación nativa: varios minutos (compila llama.cpp para arm64-v8a).

Requisitos del dispositivo: Android 13+ (API 33), arm64. Galaxy Tab A11+ cumple.

## Primer uso
1. **Modelos → Importar .gguf**: descarga un modelo con tu navegador (p. ej. *Qwen2.5-1.5B-Instruct Q4_K_M*, ≈1.1 GB) y selecciónalo. Los modelos se instalan **fuera del APK**.
2. **Cargar**. La app marca «Cabe bien / Ajustado / No cabe» según tu RAM y perfil (Básico 4 GB · Tablet 6 GB · PC 16 GB, automático o manual).
3. **Biblioteca → Importar** TXT, Markdown, PDF (con texto) o código. Se indexan y clasifican solos.
4. **Conversación**: responde usando tus documentos [n] y la memoria. Sin modelo, funciona en *modo búsqueda* (te muestra los fragmentos), sin fingir ser IA.

## Qué incluye
- **Motor**: llama.cpp (módulo `:llama`), carga/descarga de modelos, selector multimodelo, prueba de velocidad.
- **Perfiles de rendimiento** (misma app en tablet y PC; solo cambian límites).
- **Biblioteca / RAG**: búsqueda de texto completo SQLite FTS4 con reordenamiento (léxica, **no** embeddings). Importadores enchufables (`DocImporter`): añadir DOCX u OCR = una clase nueva.
- **Paquetes de conocimiento**: importa `.zip`/`.jsonl` creados por otras IA (docs, recuerdos, Q&A) de forma masiva (streaming y lotes: millones de elementos, el límite es tu almacenamiento) y datasets Alpaca/chat. Ver `PLANTILLA_PARA_OTRAS_IA.md` y `ejemplo_paquete.jsonl`. No entrena pesos.
- **Memoria persistente** (se inyecta en el prompt de sistema), **historial**, **👍/👎 + correcciones**, **ejemplos Q&A**, **exportar JSONL** (chat y Alpaca), **registro de versiones**.
- **Laboratorio de desarrollo**: proyectos aislados, editor, versiones automáticas, vista previa en WebView **sin red**, consola de errores y **agente** (plan → archivos → corrección). Ejecuta web/HTML5; otros lenguajes solo se generan.
- **Herramientas**: calculadora exacta (sin IA), voz de salida (TTS del sistema) y lista honesta de capacidades.
- **Seguridad**: rutas validadas (sin `..`), confirmación para borrar, copia previa en `.history`, registro de operaciones, sin permiso de Internet, `allowBackup=false`.
- **Personalización total**: 8 temas + colores propios por matiz, fondos (sólido, 6 degradados, aurora animada, cuadrícula, **tu imagen** con oscurecido y desenfoque), transparencia y redondeo de tarjetas, densidad, tipografías y tamaño, **teclado propio** (4 estilos, altura, opacidad, color, vibración, fila numérica, acentos), mascota on/off, nombre, prompt de sistema.

## Lo que NO hace todavía (sin maquillaje)
- **Entrenar pesos / LoRA en el dispositivo**: no. Exporta el dataset y entrena en un PC (≥16 GB). Biblioteca y memoria **no** son entrenamiento.
- Generar/editar **imágenes y vídeo**, **audio**, **reconocimiento de voz**, DOCX/imágenes/OCR: pendientes (ver requisitos en *Herramientas*).
- PDF escaneados (sin texto) requieren OCR: se avisa al importar.
- El teclado propio edita al final del texto (para cursor libre/voz usa el del sistema).
- Contexto nativo fijo de 8192 tokens y solo CPU (la tablet no tiene GPU compatible). El contexto de un chat reabierto se reconstruye con un resumen de los últimos 6 mensajes.
- Calidad de respuestas = la del modelo pequeño que cargues; un 1.5B no igualará a un modelo grande.

## Estructura
```
app/    UI Compose, ViewModel, SQLite, importadores, sandbox, agente
llama/  Módulo del motor (JNI + CMake) basado en examples/llama.android de llama.cpp
llama.cpp/  Código fuente de llama.cpp (MIT), commit 2fff9e6
```
Pruebas: `./gradlew :app:testDebugUnitTest` (`app/src/test/.../LogicTest.kt`). Dentro de la app: *Diagnóstico → Ejecutar pruebas*.

## Licencias
llama.cpp (MIT) · pdfbox-android (Apache 2.0) · AndroidX/Compose (Apache 2.0). Revisa la licencia de cada modelo GGUF que uses.
