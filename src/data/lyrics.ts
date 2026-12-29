import { LyricLine } from '@/src/types/music';

/**
 * Built-in synced lyrics (timestamps in seconds) for selected songs.
 * Some songs are intentionally omitted so the user can experience the
 * "Letras no disponibles" dialog and add custom synced or plain lyrics.
 */
export const DEFAULT_LYRICS: Record<string, LyricLine[]> = {
  'song-1': [
    { time: 0, text: 'La cal recuerda el sol de ayer' },
    { time: 14, text: 'El arco guarda la marea en calma' },
    { time: 28, text: 'Camino lento sin mirar atrás' },
    { time: 44, text: 'La tarde tiñe el agua de terracota' },
    { time: 60, text: 'Tu voz regresa con el viento tibio' },
    { time: 78, text: 'Se queda quieto el tiempo en la terraza' },
    { time: 96, text: 'Y cada cuerda canta sin apuro' },
    { time: 114, text: 'Bajo la luz que abraza el horizonte' },
    { time: 134, text: 'No hace falta prometer el día' },
    { time: 154, text: 'Basta este instante claro frente al mar' },
    { time: 176, text: 'Cuando la sombra alarga las paredes' },
    { time: 196, text: 'El sol se va, la calma permanece' },
  ],
  'song-2': [
    { time: 0, text: 'Salitre en las manos al caer la luz' },
    { time: 18, text: 'Dorado espejo sobre el puerto quieto' },
    { time: 36, text: 'Tus pasos dejan ecos de verano' },
    { time: 54, text: 'Mientras el cielo cambia hacia el carmín' },
    { time: 72, text: 'Respira hondo el aire de la costa' },
    { time: 92, text: 'Todo lo urgente pierde su tamaño' },
    { time: 112, text: 'Y nos envuelve una canción sencilla' },
    { time: 134, text: 'Como la ola que regresa siempre' },
    { time: 156, text: 'Salitre dorado, memoria encendida' },
    { time: 176, text: 'Que guarda en silencio lo que fuimos hoy' },
  ],
  'song-4': [
    { time: 0, text: 'Bruma de vidrio sobre el malecón' },
    { time: 22, text: 'La tarde gris se vuelve azul profundo' },
    { time: 46, text: 'Cada suspiro flota en el vacío' },
    { time: 72, text: 'Donde la espuma escribe sin borrar' },
    { time: 98, text: 'No hay prisa alguna en esta costa fría' },
    { time: 126, text: 'El pulso lento marca la quietud' },
    { time: 154, text: 'Escucho el faro lejos, casi humano' },
    { time: 184, text: 'Guiando luces bajo el cielo abierto' },
    { time: 214, text: 'Y vuelve a abrirse el agua en silencio' },
    { time: 238, text: 'Hasta que todo vuelve a respirar' },
  ],
  'song-7': [
    { time: 0, text: 'Sombra de olivo sobre piedra blanca' },
    { time: 16, text: 'Un hilo fino de guitarra suena' },
    { time: 34, text: 'La siesta cruza lenta el patio abierto' },
    { time: 52, text: 'Con aroma a tierra y aire limpio' },
    { time: 72, text: 'Las hojas dibujan mapas en el muro' },
    { time: 92, text: 'Y cada nota cae como rocío' },
    { time: 112, text: 'Qué fácil es quedarse aquí despierto' },
    { time: 134, text: 'Mirando cómo gira la luz tibia' },
    { time: 158, text: 'En el compás sereno de la tarde' },
  ],
  'song-10': [
    { time: 0, text: 'Llueve despacio sobre el ventanal' },
    { time: 18, text: 'La ciudad borra sus aristas grises' },
    { time: 38, text: 'Una lámpara ámbar cuida la mesa' },
    { time: 58, text: 'Mientras la aguja busca el primer surco' },
    { time: 78, text: 'Acordes suaves llenan el silencio' },
    { time: 98, text: 'Cada gota lleva su propio ritmo' },
    { time: 120, text: 'No espero llamadas ni relojes nuevos' },
    { time: 142, text: 'Solo este humo leve de café nocturno' },
    { time: 166, text: 'Y tu recuerdo en medio del cristal' },
    { time: 192, text: 'Afuera llueve, adentro sigue tibio' },
  ],
  'song-11': [
    { time: 0, text: 'Luz encendida en el cuarto de al lado' },
    { time: 20, text: 'Un vinilo gira sin mirar la hora' },
    { time: 42, text: 'Sombras alargadas bailan por el techo' },
    { time: 66, text: 'Como notas sueltas de un piano viejo' },
    { time: 90, text: 'La noche baja el volumen del mundo' },
    { time: 116, text: 'Y deja espacio para respirar' },
    { time: 142, text: 'Lámpara ámbar, calma compartida' },
    { time: 172, text: 'Hasta que asome el cielo de mañana' },
  ],
  'song-13': [
    { time: 0, text: 'Una línea fina divide el silencio' },
    { time: 24, text: 'Arena dorada en curva serena' },
    { time: 50, text: 'El viento escribe versos fugaces' },
    { time: 78, text: 'Que el sol de la tarde vuelve a iluminar' },
    { time: 108, text: 'No hay huella fija en este paisaje' },
    { time: 140, text: 'Solo horizonte abierto y quietud' },
    { time: 172, text: 'Las cuerdas guardan toda la distancia' },
    { time: 204, text: 'Y el cielo desciende en calma total' },
  ],
  'song-16': [
    { time: 0, text: 'Gira el aluminio bajo luz cobalto' },
    { time: 16, text: 'Un pulso tibio nace en la consola' },
    { time: 34, text: 'Las luces de la avenida se reflejan' },
    { time: 52, text: 'Como destellos rosas en el cielo' },
    { time: 72, text: 'Sube la frecuencia sin pedir permiso' },
    { time: 92, text: 'El ritmo marca el paso de la noche' },
    { time: 114, text: 'Sigo el rastro vivo del vinilo antiguo' },
    { time: 136, text: 'Cruzando puentes hechos de sonido' },
    { time: 160, text: 'Cuando amanezca en el norte distante' },
    { time: 186, text: 'Seguiremos bailando en otra frecuencia' },
  ],
  'song-17': [
    { time: 0, text: 'La aguja cae sobre el borde azul' },
    { time: 18, text: 'Chispas analógicas abren el cuarto' },
    { time: 38, text: 'Tu sombra cruza lenta la pista fría' },
    { time: 58, text: 'Con ojos puestos en la madrugada' },
    { time: 78, text: 'Un bajo limpio empuja hacia adelante' },
    { time: 100, text: 'Sin retroceso ni miedo al reloj' },
    { time: 124, text: 'Cobalto y fuego en el mismo acorde' },
    { time: 150, text: 'Mientras el disco sigue dando vueltas' },
    { time: 178, text: 'No pares ahora, déjalo sonar' },
  ],
};

/**
 * Parses user-supplied lyrics text.
 * Supports LRC timestamps like `[01:23] Línea` or `[01:23.45] Línea`.
 * If no timestamps are present, returns plain unsynced lines.
 */
export function parseLyricsInput(raw: string): LyricLine[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const lrcRegex = /^\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]\s*(.*)$/;
  const hasTimestamps = lines.some((l) => lrcRegex.test(l));

  if (!hasTimestamps) {
    return lines.map((text) => ({ text }));
  }

  const parsed: LyricLine[] = [];
  for (const line of lines) {
    const match = line.match(lrcRegex);
    if (match) {
      const mins = parseInt(match[1], 10);
      const secs = parseInt(match[2], 10);
      const fracRaw = match[3];
      const frac = fracRaw ? parseInt(fracRaw, 10) / Math.pow(10, fracRaw.length) : 0;
      const text = match[4].trim();
      if (text) {
        parsed.push({ time: mins * 60 + secs + frac, text });
      }
    } else {
      parsed.push({ text: line });
    }
  }

  return parsed.sort((a, b) => (a.time ?? Number.MAX_SAFE_INTEGER) - (b.time ?? Number.MAX_SAFE_INTEGER));
}

export function formatLyricsForEditor(lines: LyricLine[]): string {
  return lines
    .map((line) => {
      if (typeof line.time === 'number' && Number.isFinite(line.time)) {
        const mins = Math.floor(line.time / 60)
          .toString()
          .padStart(2, '0');
        const secs = Math.floor(line.time % 60)
          .toString()
          .padStart(2, '0');
        return `[${mins}:${secs}] ${line.text}`;
      }
      return line.text;
    })
    .join('\n');
}
