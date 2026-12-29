import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Song } from '@/src/types/music';
import { ArtworkImage } from './ArtworkImage';
import { formatDuration } from '@/src/utils/format';

interface AboutSongModalProps {
  open: boolean;
  song: Song;
  playCount: number;
  hasLyrics: boolean;
  isSyncedLyrics: boolean;
  onClose: () => void;
}

const NOTE_NAMES_ES = [
  'Do',
  'Do♯',
  'Re',
  'Mi♭',
  'Mi',
  'Fa',
  'Fa♯',
  'Sol',
  'La♭',
  'La',
  'Si♭',
  'Si',
];

const MODE_LABELS_ES: Record<string, string> = {
  major: 'mayor',
  minor: 'menor',
  dorian: 'dórico',
  lydian: 'lidio',
};

const TIMBRE_LABELS_ES: Record<string, string> = {
  'warm-keys': 'Piano eléctrico cálido',
  'ambient-pad': 'Textura ambiental',
  plucked: 'Cuerda pulsada',
  'lo-fi': 'Acordes lo-fi',
  strings: 'Cuerdas suaves',
  'analog-synth': 'Sintetizador analógico',
};

function formatBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes)) return 'En memoria';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AboutSongModal({
  open,
  song,
  playCount,
  hasLyrics,
  isSyncedLyrics,
  onClose,
}: AboutSongModalProps) {
  const musicalKey = song.synth
    ? `${NOTE_NAMES_ES[song.synth.rootMidi % 12]} ${MODE_LABELS_ES[song.synth.mode] ?? song.synth.mode}`
    : null;

  const techRows: { label: string; value: string }[] = [
    { label: 'Título', value: song.title },
    { label: 'Artista', value: song.artistName },
    { label: 'Álbum', value: song.albumTitle },
    { label: 'Género', value: song.genre },
    { label: 'Año', value: String(song.year) },
    { label: 'Pista', value: `#${song.trackNumber}` },
    { label: 'Duración', value: formatDuration(song.duration) },
    { label: 'Reproducciones', value: String(playCount) },
    {
      label: 'Letras',
      value: hasLyrics
        ? isSyncedLyrics
          ? 'Sincronizadas (LRC)'
          : 'Texto plano'
        : 'No disponibles',
    },
    {
      label: 'Motor de audio',
      value: song.isLocal ? 'Archivo local (HTML5 Audio)' : 'Síntesis Web Audio API',
    },
    {
      label: 'Formato',
      value: song.isLocal
        ? song.audioMeta?.format ?? 'Audio comprimido'
        : 'PCM flotante 32-bit estéreo',
    },
    {
      label: 'Frecuencia de muestreo',
      value: song.audioMeta?.sampleRate
        ? `${(song.audioMeta.sampleRate / 1000).toFixed(1)} kHz`
        : '48.0 kHz',
    },
  ];

  if (song.isLocal && song.audioMeta?.bitrateKbps) {
    techRows.push({ label: 'Tasa de bits', value: `${song.audioMeta.bitrateKbps} kbps` });
  }

  if (song.isLocal && song.audioMeta?.fileSizeBytes) {
    techRows.push({ label: 'Tamaño de archivo', value: formatBytes(song.audioMeta.fileSizeBytes) });
  }

  if (song.isLocal && song.audioMeta?.fileName) {
    techRows.push({ label: 'Archivo', value: song.audioMeta.fileName });
  }

  if (song.synth) {
    techRows.push({ label: 'Tempo', value: `${song.synth.bpm} BPM` });
    if (musicalKey) {
      techRows.push({ label: 'Tonalidad', value: musicalKey });
    }
    techRows.push({
      label: 'Timbre principal',
      value: TIMBRE_LABELS_ES[song.synth.timbre] ?? song.synth.timbre,
    });
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[95] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-song-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 flex max-h-[85vh] w-full max-w-md flex-col rounded-t-[32px] bg-[var(--md-surface-container-low)] p-6 shadow-2xl sm:rounded-[32px]"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--md-outline-variant)] sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3.5">
                <ArtworkImage
                  src={song.coverUrl}
                  alt={song.title}
                  palette={song.palette}
                  cropBorder={song.cropBorder}
                  className="h-14 w-14 shrink-0 rounded-2xl shadow-sm"
                />
                <div className="min-w-0">
                  <h2
                    id="about-song-title"
                    className="font-display text-xl font-bold leading-tight text-[var(--md-on-surface)]"
                  >
                    Acerca de esta canción
                  </h2>
                  <p className="mt-0.5 truncate text-sm text-[var(--md-on-surface-variant)]">
                    Datos técnicos de audio
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex-1 divide-y divide-[var(--md-outline-variant)]/35 overflow-y-auto pr-1">
              {techRows.map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-4 py-2.5">
                  <span className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                    {row.label}
                  </span>
                  <span className="text-right text-sm font-semibold tabular-nums text-[var(--md-on-surface)]">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end pt-2 border-t border-[var(--md-outline-variant)]/35">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[var(--md-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--md-on-primary)]"
              >
                Cerrar
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
