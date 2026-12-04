# Handoff: add claude-wrapped to the portfolio

For the session that works in `~/code/ross_portfolio` (read its `CLAUDE.md` and `docs/CONTINUAR.md` first). Nothing has been changed in that repo: this is the prepared entry. State: 2026-12-04, project v0.4.1.

## Facts you can rely on (verified)
- Live: https://claude-wrapped.rossmel.com (Cloudflare Pages, project `ross-claude-wrapped`, static, EN/ES).
- Repo (public, MIT): https://github.com/rossmelabasto/ross_claude_wrapped, releases with demo videos EN/ES and a zip of cards.
- What it is: a CLI (plus a Claude Code skill) that reads the user's local Claude Code transcripts, counts them, and renders with Remotion a 57.5 s vertical video (11 scenes, original music composed as code with MIDI + FluidSynth) and 12 PNG share cards (6 designs x story 9:16 and post 4:5). EN/ES.
- Privacy by design: 100% local, no network in the analyzer/CLI (a test enforces it, and `unshare -rn` proves it), `--anon-folders`, `--exclude-words`, summary of what appears on screen.
- Numbers on the site and in the release are INVENTED demo data. Do not show Rossmel's real stats in the portfolio unless he says so.
- Credit line used everywhere: "made by rossmel.com".

## Steps
1. Images (fictional data only, so they are allowed): copy from the wrapped repo `site/assets/card-self.webp`, `card-moments.webp`, `card-top-tool.webp` and `poster.jpg` to `public/img/projects/claude-wrapped/` (convert/resize with `magick ... -resize 1440x -quality 85 x.webp`; check `w`/`h` with `magick identify`). Cover: `poster.jpg` (9:16 video frame) or the `self` card.
2. Add the object below to `projects` in `src/data/profile.ts` (after `tools`, same style; content only lives there). Fill `w`/`h` from step 1. Keep the `==...==` bold marker convention.
3. Optional blog article ES+EN (see CLAUDE.md rule): "A Wrapped video of your AI usage that never leaves your machine", about the local-first design (no-network test, `unshare -rn`, skill that never reads transcripts, music as code). Ask Rossmel before writing it.
4. `npm run build && npm run check && npm run og` (new OG image for the project; commit `public/og/`), then `npm run verify`. Update the "Estado" section of CLAUDE.md and the README as the portfolio rules say. Commit with Conventional Commits (`feat(proyectos): claude-wrapped ...`).

## Entry (paste, then adjust w/h)
```ts
  {
    slug: 'claude-wrapped',
    name: 'claude-wrapped',
    year: '2026',
    kind: { es: 'Proyecto personal · Open source', en: 'Personal project · Open source' },
    group: 'own',
    areas: ['apps', 'ai'],
    tagline: {
      es: 'Tu año con Claude Code como video y tarjetas para compartir, estilo "Wrapped", generado 100 % en tu máquina.',
      en: 'Your year with Claude Code as a video and share cards, "Wrapped" style, generated 100% on your machine.',
    },
    problem: {
      es: 'Quería ver cómo trabajo de verdad con un agente: cuántos mensajes, a qué horas, qué herramientas. Las opciones que había eran reportes de terminal o servicios que piden subir el historial, y ese historial tiene código, rutas y nombres de clientes. Hice un programa que lo cuenta en tu equipo y renderiza un video vertical con música propia y tarjetas, sin subir nada.',
      en: 'I wanted to see how I really work with an agent: how many messages, at what hours, which tools. What existed were terminal reports or services that ask you to upload your history, and that history holds code, paths and client names. I built a program that counts it on your machine and renders a vertical video with its own music, plus share cards, uploading nothing.',
    },
    role: {
      es: 'Idea, diseño y desarrollo, con Claude Code como pareja de programación.',
      en: 'Idea, design and development, with Claude Code as a pair programmer.',
    },
    highlights: {
      es: [
        'Video de 57 s en 1080×1920 hecho con ==Remotion== (React): 11 escenas, estética propia de fondo con grano y formas iridiscentes, y cada corte cae en un tiempo fuerte de la música.',
        'Música original compuesta como código (MIDI con mido + FluidSynth con un SoundFont libre), un ritmo distinto por escena, a 96 bpm para que el corte sea lento y cómodo.',
        '12 tarjetas PNG (6 diseños en formato historia y post) renderizadas con la misma base que el video, en español e inglés.',
        'Privacidad comprobable: el código que cuenta no tiene red (una prueba automática lo exige), se puede renderizar sin red con `unshare -rn`, y antes de renderizar imprime qué saldrá en pantalla.',
        'También funciona como skill de Claude Code, con la regla de que el modelo nunca lee las transcripciones: solo ejecuta el programa.',
      ],
      en: [
        'A 57 s, 1080×1920 video made with ==Remotion== (React): 11 scenes, its own look with a grainy background and iridescent shapes, and every cut lands on a downbeat of the music.',
        'Original music composed as code (MIDI with mido + FluidSynth with a free SoundFont), a different groove per scene, at 96 bpm so the cuts feel slow and comfortable.',
        '12 PNG cards (6 designs in story and post formats) rendered from the same base as the video, in Spanish and English.',
        'Verifiable privacy: the counting code has no network (an automated test requires it), it can render with no network via `unshare -rn`, and before rendering it prints what will appear on screen.',
        'It also works as a Claude Code skill, with the rule that the model never reads the transcripts: it only runs the program.',
      ],
    },
    learned: {
      es: [
        'Contar bien importa más que el diseño: las sesiones reanudadas copian su historial y las respuestas se escriben una vez por bloque, así que sin deduplicar por id los números salían inflados varias veces.',
        'Si la música va pre-renderizada, la cuadrícula de tiempo manda: cambiar la duración de una escena obliga a recomponer, así que la decidí al principio.',
        'Decir "es local" no alcanza: lo hice verificable con una prueba y un comando que cualquiera puede correr.',
      ],
      en: [
        'Counting right matters more than the design: resumed sessions copy their history and responses are written once per block, so without deduplicating by id the numbers came out inflated several times over.',
        'With pre-rendered music the timing grid rules: changing a scene\'s length means recomposing, so I fixed it early.',
        'Saying "it\'s local" is not enough: I made it verifiable with a test and a command anyone can run.',
      ],
    },
    stack: ['Remotion', 'React', 'TypeScript', 'Node.js', 'FluidSynth', 'MIDI', 'Cloudflare Pages'],
    links: [{ label: 'GitHub', href: 'https://github.com/rossmelabasto/ross_claude_wrapped' }],
    gallery: [
      { src: '/img/projects/claude-wrapped/card-self.webp', w: 540, h: 675, alt: { es: 'Tarjeta "Tu yo programador" con datos de demostración', en: '"Your coding self" card with demo data' } },
      { src: '/img/projects/claude-wrapped/card-moments.webp', w: 540, h: 675, alt: { es: 'Tarjeta "Tus mejores momentos" con datos de demostración', en: '"Your top moments" card with demo data' } },
      { src: '/img/projects/claude-wrapped/card-top-tool.webp', w: 540, h: 675, alt: { es: 'Tarjeta de la herramienta más usada, con datos de demostración', en: 'Top tool card with demo data' } },
    ],
    live: 'claude-wrapped.rossmel.com',
    doodle: 'cards',
    accent: '#afff00',
    featured: false,
    cv: false,
  },
```
(Check `w`/`h` against the real image sizes. If the portfolio's gallery expects wide screenshots, use `poster.jpg` or a montage instead.)
