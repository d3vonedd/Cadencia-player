import { Song } from '@/src/types/music';

export const HOME_SUBTITLES: string[] = [
  '¿Qué te apetece escuchar hoy?',
  'Dale play y deja que la música marque el ritmo.',
  '¿Algo tranquilo para desconectar o más energía?',
  'Cada canción guarda un momento especial.',
  'Tu biblioteca lista para acompañarte.',
  '¿Listo para descubrir tu próximo tema favorito?',
  'Un buen acorde siempre cambia el ambiente.',
  'Encuentra el sonido perfecto para este instante.',
  '¿Qué historia quieres poner de fondo hoy?',
  'Pon los auriculares y tómate un respiro.',
  'Hoy suena bien para probar algo distinto.',
  '¿Con cuál empezamos el día?',
  'Las mejores pausas empiezan con una canción.',
  'Mezcla tus clásicos con nuevos descubrimientos.',
];

let lastSubtitleIdx = -1;

export function pickRandomSubtitle(): string {
  if (HOME_SUBTITLES.length <= 1) return HOME_SUBTITLES[0] ?? '';
  let idx = Math.floor(Math.random() * HOME_SUBTITLES.length);
  if (idx === lastSubtitleIdx) {
    idx = (idx + 1) % HOME_SUBTITLES.length;
  }
  lastSubtitleIdx = idx;
  return HOME_SUBTITLES[idx];
}

export interface MoodPlaylist {
  id: string;
  title: string;
  subtitle: string;
  gradient: string;
  songs: Song[];
}

export function generateMoodPlaylists(songs: Song[]): MoodPlaylist[] {
  const byBpm = (min: number, max: number) =>
    songs.filter((s) => s.synth && s.synth.bpm >= min && s.synth.bpm <= max);

  const byGenre = (terms: string[]) =>
    songs.filter((s) => {
      const g = s.genre.toLowerCase();
      return terms.some((t) => g.includes(t));
    });

  const unique = (list: Song[]) => {
    const seen = new Set<string>();
    const out: Song[] = [];
    for (const s of list) {
      if (!seen.has(s.id)) {
        seen.add(s.id);
        out.push(s);
      }
    }
    return out;
  };

  const ensureMin = (primary: Song[], fallbackPool: Song[], count = 4): Song[] => {
    const list = unique(primary);
    if (list.length >= count) return list;
    return unique([...list, ...fallbackPool]).slice(0, Math.max(count, list.length));
  };

  return [
    {
      id: 'mood-feliz',
      title: 'Feliz',
      subtitle: 'Ritmos cálidos y luminosos',
      gradient: 'linear-gradient(135deg, #D97736 0%, #B84A39 100%)',
      songs: ensureMin(
        [
          ...songs.filter((s) => s.synth?.mode === 'major' || s.synth?.mode === 'lydian'),
          ...byGenre(['indie', 'acústico']),
        ],
        songs
      ),
    },
    {
      id: 'mood-ejercicio',
      title: 'Ejercicio',
      subtitle: 'Pulsos altos para moverte',
      gradient: 'linear-gradient(135deg, #2D5A9E 0%, #5B3D8C 100%)',
      songs: ensureMin([...byBpm(95, 220), ...byGenre(['synth', 'pop', 'electr'])], songs),
    },
    {
      id: 'mood-relax',
      title: 'Relajación',
      subtitle: 'Bajar el ritmo y respirar',
      gradient: 'linear-gradient(135deg, #2E6B5E 0%, #1F5B72 100%)',
      songs: ensureMin([...byBpm(50, 80), ...byGenre(['ambiental', 'neocl'])], songs),
    },
    {
      id: 'mood-enfoque',
      title: 'Enfoque',
      subtitle: 'Texturas suaves para estudiar',
      gradient: 'linear-gradient(135deg, #8B6924 0%, #5C5330 100%)',
      songs: ensureMin([...byGenre(['neocl', 'ambiental', 'acústico'])], songs),
    },
    {
      id: 'mood-noche',
      title: 'Noche',
      subtitle: 'Acordes serenos de madrugada',
      gradient: 'linear-gradient(135deg, #54386E 0%, #2C3057 100%)',
      songs: ensureMin(
        [
          ...byGenre(['jazz', 'lo-fi', 'synth']),
          ...songs.filter((s) => s.synth?.mode === 'minor' || s.synth?.mode === 'dorian'),
        ],
        songs
      ),
    },
    {
      id: 'mood-viaje',
      title: 'Viaje',
      subtitle: 'Canciones para el camino',
      gradient: 'linear-gradient(135deg, #3E694C 0%, #6B5C2E 100%)',
      songs: ensureMin([...byBpm(78, 106), ...byGenre(['indie', 'folk'])], songs),
    },
  ];
}
