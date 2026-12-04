# ross_claude_wrapped

Un **video estilo Spotify Wrapped de tu año con Claude Code**. Lee las transcripciones que Claude Code ya guarda en tu máquina (`~/.claude/projects`), cuenta cosas y renderiza un video vertical de 58 segundos (1080×1920, listo para Reels / TikTok / Shorts) con una banda sonora que cambia de ritmo en cada escena. También genera **tarjetas para compartir** (PNG, historia 9:16 y post 4:5) como «Tu yo programador», «Tus mejores momentos» y tarjetas coleccionables de herramienta y carpeta top.

Todo corre en local. No se sube nada, y no hace falta API key ni cuenta.

[English](README.md) · [Web](https://claude-wrapped.rossmel.com)

![Vista previa de las once escenas](docs/preview.jpg)

*Vista previa con números inventados (en inglés). El video demo completo, en inglés y español, está en el [último release](https://github.com/rossmelabasto/ross_claude_wrapped/releases/latest).*

## Qué muestra el video

| # | Escena | Muestra |
|---|--------|---------|
| 1 | Intro | tu período y el año |
| 2 | Mensajes | prompts que escribiste, sesiones, días activos |
| 3 | Horas | tiempo activo de trabajo (las pausas de más de 30 min no cuentan) |
| 4 | Palabra del año | tu palabra más usada y cuántas veces dijiste por favor / gracias |
| 5 | Hora favorita | un histograma hora por hora |
| 6 | Racha | la racha más larga de días seguidos y tu día más intenso |
| 7 | Acciones | llamadas a herramientas y tus favoritas (los servidores MCP se agrupan) |
| 8 | Modelos | porcentaje de respuestas por modelo |
| 9 | Tokens | tokens que escribió Claude, en "novelas" |
| 10 | Carpetas | las cuatro carpetas donde más hablaste con Claude |
| 11 | Final | tu "tipo de usuario", por ejemplo *Orquestador Nocturno* |

## Inicio rápido

Necesitas Node.js 20 o superior. El primer render descarga un Chrome sin pantalla (unos 100 MB) que usa Remotion.

```bash
git clone https://github.com/rossmelabasto/ross_claude_wrapped
cd ross_claude_wrapped
npm install
node bin/cli.mjs --lang es        # este año, en español  ->  claude-wrapped-2026.mp4
node bin/cli.mjs                  # en inglés
```

Un render tarda unos dos minutos. Si prefieres no descargar Chrome, usa el que ya tienes: `--browser /usr/bin/chromium`. En una máquina de 16 GB añade `--concurrency 3`.

### Opciones

```
-l, --lang <en|es|pt|fr> idioma del video (por defecto: en)
    --prices <e,s,cl,ce>  USD por millón de tokens (entrada, salida, lectura de caché, escritura de caché): agrega una línea de costo estimado. Los precios los pones tú; nada se consulta
-y, --year <AAAA>        año calendario a resumir (por defecto: el año actual)
    --all                usa todo tu historial en vez de un año
    --since / --until    rango de fechas, AAAA-MM-DD
-o, --out <archivo.mp4>  archivo de salida
    --stats-only         imprime los números en JSON y termina (sin video)
    --stats <archivo>    renderiza desde un archivo de números en vez de leer ~/.claude
    --anon-folders       muestra "project A, B, C..." en vez de los nombres de tus carpetas
    --no-music           renderiza sin la banda sonora
    --music <archivo>    usa tu propio audio (57,5 s)
    --cards              genera también las imágenes para compartir en <salida>-cards/
    --cards-only         genera solo las imágenes (rápido, sin video)
    --projects-dir <dir> carpeta de transcripciones (por defecto: $CLAUDE_CONFIG_DIR/projects o ~/.claude/projects)
    --browser <ruta>     usa este Chrome/Chromium
    --concurrency <n>    hilos de render
    --crf <n>            calidad, 18 (mejor) a 30 (más liviano). Por defecto 22
```

## Números honestos
- **Periodo.** Claude Code borra las transcripciones antiguas después de un tiempo (`cleanupPeriodDays` en `~/.claude/settings.json`). Si tu historial no llega al 1 de enero, la intro dice «DESDE 17 SEP» en vez de «TU 2026» y el CLI te avisa. Sube ese valor para guardar más la próxima vez.
- **Solo lo que escribiste.** Se excluyen las entradas que Claude Code marca como no humanas (`origin.kind`) o enviadas por el SDK (`promptSource: sdk`, p. ej. `claude -p`); las transcripciones antiguas usan una heurística.
- **Cambios de formato.** Si Claude Code cambia su formato, el CLI avisa cuando no reconoce nada o no puede leer muchas líneas, en vez de entregar un video equivocado pero creíble.
- **Pocos datos.** Con historiales muy cortos, las escenas vacías se reemplazan (día de la semana más intenso, sesión más larga) en vez de mostrarse en blanco.

## Tarjetas para compartir

![Tarjetas para compartir](docs/cards.jpg)

```bash
node bin/cli.mjs --cards-only            # 12 PNG: 6 tarjetas x (historia 1080x1920, post 1080x1350)
node bin/cli.mjs --cards --lang es       # video + tarjetas, en español
```

Tarjetas: `self` (tu yo programador, estilo coleccionable), `moments` (tus cinco números), `year` (tu número grande), `top-tool`, `top-folder` y `top-word`. Llevan el mismo texto que el video, así que `--anon-folders` también les aplica.

## Como skill de Claude Code

`skills/claude-wrapped/SKILL.md` deja que Claude Code lo ejecute por ti («hazme mi Claude Wrapped»). La skill solo corre el CLI y tiene prohibido leer tus transcripciones. Copia la carpeta a `~/.claude/skills/claude-wrapped/` para instalarla.

## Privacidad

- Solo **lee** `~/.claude/projects/**/*.jsonl` y escribe el mp4 donde le digas. No hace llamadas de red, salvo la descarga única de Chrome que hace Remotion.
- Lo que puede salir en pantalla: conteos, fechas, nombres de modelos y herramientas, **tus palabras más usadas** (palabras sueltas, tomadas de los primeros 700 caracteres de cada prompt, sin bloques de código, URLs ni rutas) y **nombres de carpetas** (solo el último tramo de la ruta).
- Antes de publicarlo: el CLI imprime **qué va a salir en pantalla** (palabras, carpetas, herramientas, modelos) cada vez. Usa `--anon-folders` para nombres de clientes y `--exclude-words a,b` para palabras que no quieras mostrar; `--stats-only` imprime los números sin renderizar.
- Compruébalo tú mismo: en Linux, `unshare -rn node bin/cli.mjs --cards-only --browser /usr/bin/chromium` renderiza en un espacio sin red. Instala con `npm ci --ignore-scripts`. Detalles en [SECURITY.md](SECURITY.md).

## Cómo se cuentan los números

- **Mensajes**: entradas que escribiste tú. Se excluyen resultados de herramientas, inyecciones de `<system-reminder>`, resúmenes de compactación y turnos de subagentes. Las sesiones reanudadas copian su historial en un archivo nuevo, así que cada entrada se cuenta una sola vez por su id.
- **Prompts de automatización**: los mensajes enviados con `claude -p` o el SDK se ven igual que los escritos a mano en la transcripción, así que también cuentan.
- **Horas activas**: el tiempo entre eventos consecutivos cuando la pausa es menor a 30 minutos.
- **Herramientas y tokens**: una respuesta de Claude se escribe una vez por bloque de contenido; cada llamada a herramienta se cuenta una vez por su id y el uso de tokens de una respuesta una vez por id de mensaje (el valor mayor).
- **"Novelas"**: tokens de salida × 0,75 palabras por token ÷ 80 000 palabras por novela. Es un chiste con fórmula, no una medición.
- **Fechas y horas** usan la zona horaria de tu computadora (`TZ=...` para cambiarla).
- **Tipo de usuario**: *cuándo* trabajas (nocturno ≥ 40 % de mensajes entre 8 pm y 5 am, madrugador ≥ 30 % entre 5 y 10 am, de oficina ≥ 50 % entre 9 y 6 pm) más *cómo* trabajas (8+ carpetas con uso real → orquestador; si no, decide tu herramienta principal). Es para sacarte una sonrisa.

## Personalizar

```bash
npm run studio     # vista previa en vivo en Remotion Studio, con números de demo
```

- **Textos e idiomas**: todo lo visible está en `src/video/i18n.ts`. Para agregar un idioma, añade una clave en `text` y una configuración regional de números en `locales`, y permítelo en `bin/cli.mjs`.
- **Aspecto**: colores y rejilla de tiempos en `src/video/theme.ts`, escenas en `src/video/Wrapped.tsx`.
- **Números**: `src/analyze.mjs` es una función asíncrona (`analyze({ year })`) que puedes importar en tus propios scripts.

## La música

La banda sonora de `public/music.mp3` se compuso para este proyecto como código: `music/compose.py` escribe un archivo MIDI y lo renderiza con [FluidSynth](https://www.fluidsynth.org/) y el SoundFont gratuito [GeneralUser GS](https://schristiancollins.com/generaluser.php). Va a 96 bpm, así que una escena son exactamente dos compases (5 s) y cada corte del video cae en un tiempo fuerte. Cada escena tiene su propio ritmo (drop EDM, trap, funk, pulso nocturno, rock, techno, piano, segundo drop, medio tiempo orquestal y final).

Para cambiarla, edita la canción y renderiza de nuevo (necesita `pip install mido`, `fluidsynth`, `ffmpeg` y el SoundFont):

```bash
python music/compose.py --soundfont /ruta/a/GeneralUser-GS.sf2
```

## Desarrollo

```bash
npm test           # tests unitarios del analizador, con transcripciones sintéticas
npm run typecheck  # revisión de TypeScript del video
```

Los commits siguen [Conventional Commits](https://www.conventionalcommits.org/) y las versiones SemVer. Ver [CONTRIBUTING.md](CONTRIBUTING.md).

## Proyectos parecidos

Otras personas hicieron resúmenes tipo Wrapped para Claude Code, casi todos como reportes de terminal o tarjetas para compartir: [cc-wrapped](https://github.com/levifig/cc-wrapped), [claude-wrapped](https://pypi.org/project/claude-wrapped/), [claude-code-wrapped](https://pypi.org/project/claude-code-wrapped/). Este se enfoca en un video listo para publicar, con música, en inglés y español.

## Marcas
«Claude» y «Claude Code» pertenecen a Anthropic y «Wrapped» a Spotify. Es un proyecto independiente y no oficial, inspirado en el formato de resumen anual; no copia ningún recurso de Spotify.

## Licencia

MIT para el código y la música. Las fuentes incluidas, JetBrains Mono y Unbounded, están bajo la SIL Open Font License 1.1 (`public/fonts/OFL.txt`). Sin afiliación con Anthropic ni Spotify.
