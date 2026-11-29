/* =====================================================================
   EISEN OS 12 NOVA · Catálogo de apps nuevas (manifiestos de carga diferida)
   Cada app se descarga y arranca solo al abrirla, como las de 9.0, 10.0 y PRIME.
   ===================================================================== */
(() => {
  'use strict';
  const E = window.EISEN, K = window.EISENKU; if (!E || !K || !K.app) return;
  const M = 'js/os12/apps/';
  const A = (id, name, icon, cat, desc, src, feats, o = {}) => K.app(Object.assign({ id, name, icon, cat, desc, src: M + src + '.js', ver: '1.0.0', v12: true, grad: o.grad || ['#ff4fa3', '#22e3a3'], w: o.w || 960, h: o.h || 640, features: feats, notes: 'Nueva en EISEN OS 12 NOVA.', kw: o.kw || '' }, o));

  A('eisenku-store', 'EISENKU Store', '🛍️', 'Internet', 'La tienda oficial de EISENKU Technology: EISEN OS, EISENKU OMNI, apps, juegos, fondos y temas. Todo gratis y sin compras.', 'store12',
    ['Descargas oficiales con huella SHA-256', 'Instala apps web directo en tu escritorio de EISEN', 'Sin conexión: abre el App Center'], { grad: ['#ff4fa3', '#9b7bff'], w: 1100, h: 720, kw: 'tienda store descargas apk eisenku omni' });
  A('streamkit', 'Estudio de Stream', '🎙️', 'Multimedia', 'Todo para tus directos: PNGtuber que habla con tu voz, chat de Twitch en pantalla, temporizador, meta y escenas.', 'creator12',
    ['PNGtuber con tus imágenes o con la mascota EISENKU', 'Chat de Twitch en vivo sin cuentas ni claves', 'Escenas: empezando, pausa, despedida'], { grad: ['#9146ff', '#ff4fa3'], w: 1040, h: 680, kw: 'twitch stream directo pngtuber vtuber overlay chat obs prism' });
  A('flipbook', 'Animador', '🎞️', 'Creatividad', 'Animación cuadro a cuadro con papel cebolla, capas de color, línea de tiempo y exportación a GIF animado o WebM.', 'creator12',
    ['Papel cebolla y reproducción en bucle', 'Hasta 120 cuadros, de 1 a 24 fps', 'Exporta GIF animado, WebM o tira PNG'], { grad: ['#f97316', '#ff4fa3'], w: 1040, h: 700, kw: 'animacion animar flipbook gif cuadros frames dibujo' });
  A('thumbmaker', 'Miniaturas y memes', '🖼️', 'Creatividad', 'Crea miniaturas para YouTube y TikTok, portadas y memes con capas de texto, imágenes y stickers.', 'creator12',
    ['Plantillas 16:9, 9:16 y 1:1', 'Texto con borde, sombra y degradado', 'Exporta PNG o JPG listo para subir'], { grad: ['#eab308', '#ff4fa3'], w: 1060, h: 700, kw: 'miniatura thumbnail meme portada youtube tiktok' });
  A('beatmaker', 'Caja de ritmos', '🥁', 'Multimedia', 'Secuenciador de 16 pasos con batería y bajo sintetizados en tiempo real. Guarda patrones y exporta WAV.', 'media12',
    ['8 pistas de batería y bajo con notas', 'Tempo, swing y volumen por pista', 'Exporta tu ritmo en WAV'], { grad: ['#22e3a3', '#0ea5e9'], w: 980, h: 640, kw: 'beat ritmo bateria musica secuenciador drum machine' });
  A('mangareader', 'Lector de manga', '📖', 'Multimedia', 'Lee manga y cómics en CBZ, ZIP o imágenes sueltas: modo manga, cómic y webtoon, con marcador.', 'media12',
    ['Lectura derecha a izquierda (manga) o vertical (webtoon)', 'Recuerda la página de cada libro', 'Zoom, doble página y pantalla completa'], { grad: ['#ef4444', '#f97316'], w: 1000, h: 720, kw: 'manga comic cbz webtoon lector libro' });
})();
