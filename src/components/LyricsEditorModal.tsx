import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trash2, X } from 'lucide-react';
import { LyricLine, Song } from '@/src/types/music';
import { formatLyricsForEditor, parseLyricsInput } from '@/src/data/lyrics';

interface LyricsEditorModalProps {
  open: boolean;
  song: Song;
  initialLines: LyricLine[];
  hasCustomLyrics: boolean;
  onClose: () => void;
  onSave: (songId: string, lines: LyricLine[]) => void;
  onClear?: (songId: string) => void;
}

export function LyricsEditorModal({
  open,
  song,
  initialLines,
  hasCustomLyrics,
  onClose,
  onSave,
  onClear,
}: LyricsEditorModalProps) {
  const [text, setText] = useState('');
  const initialLinesRef = useRef<LyricLine[]>(initialLines);
  initialLinesRef.current = initialLines;

  useEffect(() => {
    if (open) {
      setText(formatLyricsForEditor(initialLinesRef.current));
    }
  }, [open, song.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseLyricsInput(text);
    onSave(song.id, parsed);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[95] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lyrics-editor-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          />

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-[32px] bg-[var(--md-surface-container-low)] p-6 shadow-2xl sm:rounded-[32px]"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--md-outline-variant)] sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="lyrics-editor-title"
                  className="font-display text-2xl font-bold text-[var(--md-on-surface)]"
                >
                  Añadir letras
                </h2>
                <p className="mt-0.5 truncate text-sm text-[var(--md-on-surface-variant)]">
                  {song.title} · {song.artistName}
                </p>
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

            <p className="mt-3 text-xs leading-relaxed text-[var(--md-on-surface-variant)]">
              Escribe texto normal o usa formato sincronizado LRC con marcas de tiempo, por ejemplo:{' '}
              <span className="font-mono text-[var(--md-on-surface)]">[00:15] Tu línea aquí</span>.
            </p>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={9}
              autoFocus
              placeholder={'[00:00] Primera línea...\n[00:14] Segunda línea...\n[00:28] Tercera línea...'}
              className="mt-3 w-full flex-1 resize-none rounded-2xl bg-[var(--md-surface-container-highest)] p-4 font-mono text-[13px] leading-relaxed text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/55 focus:outline-2 focus:outline-[var(--md-primary)]"
            />

            <div className="mt-5 flex items-center justify-between gap-2 pt-2 border-t border-[var(--md-outline-variant)]/35">
              {hasCustomLyrics && onClear ? (
                <button
                  type="button"
                  onClick={() => {
                    onClear(song.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Eliminar</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full px-4 py-2.5 text-sm font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[var(--md-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--md-on-primary)] transition-transform active:scale-95"
                >
                  Guardar letras
                </button>
              </div>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
