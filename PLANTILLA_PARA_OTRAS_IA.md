# Cómo enseñarle cosas a EISENKU NEURAL desde otra IA

Pídele a Claude, ChatGPT, Gemini, etc. que genere un archivo **.jsonl** (una línea JSON por elemento) y guárdalo en tu tablet.
En la app: **Biblioteca → 📦 Importar paquete** (o **Entrenamiento → 📥 Importar dataset**).

## Prompt para pegar en la otra IA
> Genera un archivo JSONL (una línea JSON válida por línea, sin comentarios ni texto extra) para enseñarle a una IA local sobre: **[TEMA]**. Usa estos tipos:
> - `{"type":"doc","title":"Título","text":"Texto explicativo de varios párrafos"}`
> - `{"type":"memory","kind":"hecho","text":"Dato corto y verificable (máx. 400 caracteres)"}`
> - `{"type":"qa","question":"Pregunta","answer":"Respuesta correcta y completa"}`
> Incluye 10 docs, 20 memories y 40 qa. Escribe en español. No inventes datos: si no estás seguro, omítelo.

## Formatos aceptados
- `.jsonl` / `.json` con líneas `type: doc | memory | qa`.
- Líneas de dataset estándar: `{"instruction","output"}` (Alpaca), `{"messages":[{"role":"user",...},{"role":"assistant",...}]}` (chat), `{"question","answer"}`.
- `.zip` con cualquier mezcla de `.jsonl`, `.md` y `.txt` (sin límite de archivos; se procesa en streaming y por lotes: millones de líneas, el límite es el almacenamiento libre).

## Qué hace (y qué no)
Los `doc` se indexan en la **biblioteca**, los `memory` van a la **memoria**, los `qa` a los **ejemplos** (exportables para entrenar en PC).
**No cambia los pesos del modelo.** Revisa lo importado: la información de otra IA puede contener errores.
