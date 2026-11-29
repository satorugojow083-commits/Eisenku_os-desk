# EISEN OS 12 NOVA · `eisen_osprime` 12.0.0 (2026-11-28)

Versión 12 de EISEN OS. Parte de PRIME 11.1 y **conserva todo**: archivos, apps, juegos, ajustes y datos (`eisen_*`) siguen igual. Esta versión solo añade y corrige.

## Lo nuevo

| Área | Qué hay |
| --- | --- |
| **EISENKU Store** | La tienda oficial (eisenku.netlify.app) dentro de una ventana de EISEN. Instala apps web en tu escritorio con un toque y descarga EISEN OS, EISENKU OMNI, fondos y temas. Sin conexión abre el App Center. Canal de mensajes con origen verificado. |
| **Buscador EISEN** | Servicio propio `/search` (PC, Netlify y Cloudflare) que consulta solo motores fijos (DuckDuckGo y Bing, con respaldo) y devuelve resultados en JSON, más búsqueda de videos (`type=video`) y sugerencias (`type=suggest`). El navegador lo usa primero; en el APK y en sitios estáticos usa el de la nube. Ya no depende de proxies públicos de terceros. Caché de 10 minutos y límite por IP. |
| **Diseño NOVA** | Cristal, bordes con degradado rosa→verde en la ventana activa y en la barra, animación al abrir ventanas, iconos con brillo, barras de desplazamiento finas y 6 fondos nuevos (Aurora, Horizonte, Ondas, Cristal, Constelación y Amanecer) con versión vertical para teléfonos y tabletas. Se desactiva desde el diálogo de novedades; en bajo consumo y alto contraste quita lo costoso. |
| **Apps nuevas (6)** | EISENKU Store · Estudio de Stream (PNGtuber con micrófono, chat de Twitch de solo lectura, escenas, cuenta regresiva y meta) · Animador (cuadro a cuadro, papel cebolla, GIF, WebM y tira PNG) · Miniaturas y memes (capas, texto con borde y degradado, stickers, PNG/JPG) · Caja de ritmos (16 pasos, 8 pistas sintetizadas, WAV) · Lector de manga (CBZ/ZIP/imágenes, modo manga, cómic, doble página y webtoon, recuerda la página). Además, el acceso directo **Buscador EISEN**. |
| **Juegos nuevos (8)** | Solitario (Klondike), Neko Run, Damas, Batalla naval, Ahorcado, Palabra del día, Rompecabezas 15 y Ritmo Neko. Categorías nuevas del Game Hub: Cartas y Palabras. |
| **Mascota oficial** | La mascota de EISENKU (pelo rosa con mechón blanco, gafas, ojos verdes) aparece en novedades, PNGtuber, miniaturas y rompecabezas. |

## Corregido
- El buscador del navegador fallaba cuando los proxies públicos de terceros no respondían: ahora usa el Buscador EISEN propio.
- En Netlify ya no se publica el proxy abierto del navegador: la política de uso de Netlify (regla 2) prohíbe operar proxies abiertos y podía suspender el sitio. El navegador completo con proxy sigue en el APK y en la versión para PC, que corren en tu propio equipo.
- Pestañas desbordadas en teléfonos: ahora se desplazan con un degradado en el borde.
- Barra de tareas recortada a la derecha en pantallas de 412 px.

## Pruebas realizadas (Chrome sin pantalla, 1366×768, 1280×800 y 412×915)
- 232 entradas del catálogo, 171 apps y juegos internos abiertos uno por uno: sin errores de JavaScript (los únicos avisos son de red, porque el entorno de pruebas no tiene internet).
- 1426 clics automáticos en 11.1 y 298 en las apps y juegos nuevos: sin errores.
- Funcionales: el Buscador EISEN pinta resultados del servicio; el Animador exporta un GIF válido de 2 cuadros; la Caja de ritmos exporta un WAV estéreo de 44.1 kHz; Miniaturas exporta PNG; el Solitario reparte 52 cartas; Palabra del día evalúa una fila.

## Límites honestos
- El chat de Twitch es de solo lectura (sin iniciar sesión) y necesita internet.
- El Buscador EISEN depende de que DuckDuckGo o Bing respondan al servidor; si ambos fallan, el navegador vuelve a sus rutas anteriores y a Wikipedia.
- En Android, algunas apps de transmisión dejan de oír el micrófono si el Estudio de Stream también lo usa: prueba antes de transmitir.
