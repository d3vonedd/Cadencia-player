import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Plus, Search, X } from 'lucide-react';
import { PaletteKey, Playlist, Song } from '@/src/types/music';
import { PALETTE_LIST } from '@/src/data/palettes';
import { ArtworkImage } from './ArtworkImage';
import { cn, formatDuration } from '@/src/utils/format';

interface CreatePlaylistModalProps {
  open: boolean;
  editing?: Playlist | null;
  onClose: () => void;
  onSubmit: (data: { name: string; description: string; palette: PaletteKey }) => void;
}

export function CreatePlaylistModal({
  open,
  editing,
  onClose,
  onSubmit,
}: CreatePlaylistModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [palette, setPalette] = useState<PaletteKey>('solsticio');

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? '');
      setDescription(editing?.description ?? '');
      setPalette(editing?.palette ?? 'solsticio');
    }
  }, [open, editing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSubmit({ name: trimmed, description: description.trim(), palette });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="playlist-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 w-full max-w-md rounded-t-[32px] bg-[var(--md-surface-container-low)] p-6 shadow-2xl sm:rounded-[32px]"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--md-outline-variant)] sm:hidden" />

            <div className="flex items-center justify-between">
              <h2
                id="playlist-modal-title"
                className="font-display text-2xl font-bold text-[var(--md-on-surface)]"
              >
                {editing ? 'Editar playlist' : 'Nueva playlist'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="playlist-name"
                  className="mb-1.5 block text-xs font-medium text-[var(--md-on-surface-variant)]"
                >
                  Nombre
                </label>
                <input
                  id="playlist-name"
                  type="text"
                  autoFocus
                  maxLength={50}
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Mañanas de café"
                  className="w-full rounded-2xl bg-[var(--md-surface-container-highest)] px-4 py-3 text-[15px] text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/60 focus:outline-2 focus:outline-[var(--md-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="playlist-desc"
                  className="mb-1.5 block text-xs font-medium text-[var(--md-on-surface-variant)]"
                >
                  Descripción (opcional)
                </label>
                <input
                  id="playlist-desc"
                  type="text"
                  maxLength={100}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="¿Qué ambiente tiene esta lista?"
                  className="w-full rounded-2xl bg-[var(--md-surface-container-highest)] px-4 py-3 text-[15px] text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/60 focus:outline-2 focus:outline-[var(--md-primary)]"
                />
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium text-[var(--md-on-surface-variant)]">
                  Tono Material You
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {PALETTE_LIST.map((preset) => {
                    const selected = palette === preset.id;
                    const isMono = preset.id === 'monocromo';
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setPalette(preset.id)}
                        aria-label={`Color ${preset.label}`}
                        aria-pressed={selected}
                        title={preset.label}
                        className={cn(
                          'flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-90',
                          isMono && !selected && 'ring-1 ring-[var(--md-outline-variant)]',
                          selected &&
                            'ring-2 ring-[var(--md-on-surface)] ring-offset-2 ring-offset-[var(--md-surface-container-low)]'
                        )}
                        style={{
                          background: isMono
                            ? 'linear-gradient(135deg, #18181B 50%, #E4E4E7 50%)'
                            : preset.swatch,
                        }}
                      >
                        {selected &&
                          (isMono ? (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#18181B] text-white shadow-sm">
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            </span>
                          ) : (
                            <Check className="h-4 w-4 text-white" strokeWidth={3} />
                          ))}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-7 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-5 py-2.5 text-sm font-medium text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!name.trim()}
                className="rounded-full bg-[var(--md-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:brightness-105 active:scale-95 disabled:opacity-45"
              >
                {editing ? 'Guardar' : 'Crear playlist'}
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}

interface AddToPlaylistModalProps {
  song: Song | null;
  batch?: { title: string; subtitle: string; heading?: string; songs: Song[] } | null;
  playlists: Playlist[];
  onClose: () => void;
  onToggleSongInPlaylist: (playlistId: string, songId: string) => void;
  onAddBatchToPlaylist?: (playlistId: string, songIds: string[]) => void;
  onCreateNew: () => void;
}

export function AddToPlaylistModal({
  song,
  batch = null,
  playlists,
  onClose,
  onToggleSongInPlaylist,
  onAddBatchToPlaylist,
  onCreateNew,
}: AddToPlaylistModalProps) {
  const editable = playlists.filter((p) => !p.isSmart);
  const isOpen = Boolean(song || batch);
  const headerTitle = batch ? (batch.heading ?? 'Añadir álbum a playlist') : 'Añadir a playlist';
  const headerSubtitle = batch
    ? `${batch.title} · ${batch.subtitle}`
    : song
      ? `${song.title} · ${song.artistName}`
      : '';

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={headerTitle}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 w-full max-w-md rounded-t-[32px] bg-[var(--md-surface-container-low)] p-6 shadow-2xl sm:rounded-[32px]"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--md-outline-variant)] sm:hidden" />

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold text-[var(--md-on-surface)]">
                  {headerTitle}
                </h2>
                <p className="truncate text-sm text-[var(--md-on-surface-variant)]">
                  {headerSubtitle}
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

            <div className="mt-4 max-h-64 space-y-1 overflow-y-auto pr-1">
              {editable.map((pl) => {
                const included = batch
                  ? batch.songs.length > 0 &&
                    batch.songs.every((s) => pl.songIds.includes(s.id))
                  : song
                    ? pl.songIds.includes(song.id)
                    : false;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      if (batch) {
                        onAddBatchToPlaylist?.(
                          pl.id,
                          batch.songs.map((s) => s.id)
                        );
                      } else if (song) {
                        onToggleSongInPlaylist(pl.id, song.id);
                      }
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left transition-colors',
                      included
                        ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                        : 'hover:bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)]'
                    )}
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-sm font-semibold">{pl.name}</p>
                      <p
                        className={cn(
                          'text-xs tabular-nums',
                          included
                            ? 'text-[var(--md-on-primary-container)]/75'
                            : 'text-[var(--md-on-surface-variant)]'
                        )}
                      >
                        {pl.songIds.length}{' '}
                        {pl.songIds.length === 1 ? 'canción' : 'canciones'}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                        included
                          ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                          : 'border border-[var(--md-outline-variant)]'
                      )}
                    >
                      {included ? (
                        <Check className="h-4 w-4" strokeWidth={3} />
                      ) : batch ? (
                        <Plus className="h-4 w-4" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between gap-2 pt-2 border-t border-[var(--md-outline-variant)]/40">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCreateNew();
                }}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-[var(--md-primary)] hover:bg-[var(--md-primary-container)]/50"
              >
                <Plus className="h-4 w-4" />
                <span>Nueva playlist</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[var(--md-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--md-on-primary)]"
              >
                Listo
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface AddSongsToPlaylistModalProps {
  playlist: Playlist | null;
  songs: Song[];
  onClose: () => void;
  onToggleSong: (playlistId: string, songId: string) => void;
}

export function AddSongsToPlaylistModal({
  playlist,
  songs,
  onClose,
  onToggleSong,
}: AddSongsToPlaylistModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (playlist) setQuery('');
  }, [playlist]);

  const filtered = songs.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      s.artistName.toLowerCase().includes(q) ||
      s.albumTitle.toLowerCase().includes(q)
    );
  });

  return (
    <AnimatePresence>
      {playlist && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Agregar canciones a ${playlist.name}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 flex max-h-[82vh] w-full max-w-lg flex-col rounded-t-[32px] bg-[var(--md-surface-container-low)] p-6 shadow-2xl sm:rounded-[32px]"
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0 pr-3">
                <h2 className="font-display truncate text-xl font-bold text-[var(--md-on-surface)]">
                  Agregar canciones
                </h2>
                <p className="truncate text-sm text-[var(--md-on-surface-variant)]">
                  {playlist.name}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--md-on-surface-variant)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar canción o artista..."
                className="w-full rounded-full bg-[var(--md-surface-container-highest)] py-2.5 pl-11 pr-4 text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/65 focus:outline-2 focus:outline-[var(--md-primary)]"
              />
            </div>

            <div className="mt-4 flex-1 space-y-1 overflow-y-auto pr-1">
              {filtered.map((s) => {
                const included = playlist.songIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onToggleSong(playlist.id, s.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors',
                      included
                        ? 'bg-[var(--md-primary-container)]/75'
                        : 'hover:bg-[var(--md-surface-container-high)]'
                    )}
                  >
                    <ArtworkImage
                      src={s.coverUrl}
                      alt={s.title}
                      palette={s.palette}
                      cropBorder={s.cropBorder}
                      className="h-11 w-11 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--md-on-surface)]">
                        {s.title}
                      </p>
                      <p className="truncate text-xs text-[var(--md-on-surface-variant)]">
                        {s.artistName} · {formatDuration(s.duration)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors',
                        included
                          ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                          : 'bg-[var(--md-surface-container-highest)] text-[var(--md-on-surface)]'
                      )}
                    >
                      {included ? <Check className="h-4 w-4" strokeWidth={3} /> : <Plus className="h-4 w-4" />}
                    </span>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="py-10 text-center text-sm text-[var(--md-on-surface-variant)]">
                  No se encontraron canciones para “{query}”.
                </p>
              )}
            </div>

            <div className="mt-4 flex justify-end pt-3 border-t border-[var(--md-outline-variant)]/40">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[var(--md-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--md-on-primary)]"
              >
                Listo
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
