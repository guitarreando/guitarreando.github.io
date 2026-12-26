# Guitarreando

Aprendé guitarra desde cero, gratis y sin anuncios.

Busqué algo así y no lo encontré. Entonces decidí hacerlo yo y compartirlo con quien lo necesite.

## Qué tiene

- 23 lecciones cortas: las partes de la guitarra, las cuerdas, la escala, tablatura, quince acordes y el Himno a la alegría.
- 288 acordes en una lista por dificultad. El micrófono escucha cuerda por cuerda, dice cuál falló y tilda los que te salen.
- Sonido en cada paso, generado en el navegador.
- Un afinador que escucha tu guitarra por el micrófono. El sonido se analiza en tu dispositivo: no se graba ni se envía.
- Tu progreso queda guardado en el navegador, sin crear una cuenta.

## Cómo abrirla

No hay nada que instalar ni compilar. Abrí `index.html` en el navegador, o serví la carpeta:

```sh
python3 -m http.server 8000
```

El micrófono necesita `https` o `localhost`.

## Cómo está armada

HTML, CSS y JavaScript, sin dependencias.

| Archivo | Qué es |
|---|---|
| `index.html`, `landing.css`, `js/landing.js` | La portada |
| `app.html`, `styles.css`, `js/app.js` | Las lecciones, los acordes y el afinador |
| `js/data.js` | El contenido: acá se editan las lecciones |
| `js/chords.js` | La biblioteca de acordes |
| `js/audio.js` | El sonido de las cuerdas |
| `js/tuner.js` | La detección de notas del afinador |
| `js/ui.js` | Piezas que comparten la portada y la app |
| `js/version.js` | Versión, en formato mayor.menor.arreglo. Subirla en cada publicación para que las apps abiertas avisen |
| `js/listen.js` | El oído para acordes y canciones |
| `js/songs.js`, `js/play.js` | Las canciones y la pantalla para tocarlas |
| `manifest.webmanifest`, `sw.js`, `icons/` | Lo que la hace instalable y permite usarla sin internet |
| `js/qrcode.js` | Genera el código QR. De [Kazuhiko Arase](https://github.com/kazuhikoarase/qrcode-generator), licencia MIT |

## Letras

[Grenze](fonts/LICENSE-Grenze.txt) y [Asap](fonts/LICENSE-Asap.txt), de Omnibus-Type, con licencia SIL Open Font.

## Licencia

Copyright (C) 2026 Antonio Serrat. [GNU AGPL versión 3](LICENSE): podés usarlo, copiarlo y modificarlo. Si publicás una versión, aunque sea en otra página web, tenés que compartir su código con esta misma licencia y conservar la autoría.

Las letras y `js/qrcode.js` conservan sus propias licencias. Las canciones son de dominio público.
