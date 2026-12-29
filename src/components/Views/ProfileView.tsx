import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Camera,
  Check,
  Heart,
  Pencil,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { Album, Artist, Song, UserProfile } from '@/src/types/music';
import { ArtworkImage } from '../ArtworkImage';
import { PlayingBars } from '../PlayingBars';
import { TrackMenu } from '../TrackMenu';
import { cn, formatDuration } from '@/src/utils/format';
import {
  DEFAULT_ARTIST_SEPARATORS,
  getSongAlbumNames,
  getSongArtistNames,
  toTagKey,
} from '@/src/utils/multiTag';

interface ProfileViewProps {
  profile: UserProfile;
  songs: Song[];
  artists: Artist[];
  albums: Album[];
  playCounts: Record<string, number>;
  favoriteIds: string[];
  currentSongId: string;
  isPlaying: boolean;
  multiArtistSupport?: boolean;
  artistSeparators?: string[];
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onClose: () => void;
  onPlaySong: (song: Song, contextQueue?: Song[]) => void;
  onPlayNext: (song: Song) => void;
  onToggleFavorite: (songId: string) => void;
  onAddToPlaylist: (song: Song) => void;
  onGoToArtist: (artistId: string) => void;
  onGoToAlbum: (albumId: string) => void;
  onDeleteSong: (song: Song) => void;
  onNotify: (message: string) => void;
}

function compressAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode_failed'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas_failed'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function formatPlays(count: number): string {
  return count === 1 ? '1 reprod.' : `${count} reprod.`;
}

export function ProfileView({
  profile,
  songs,
  artists,
  albums,
  playCounts,
  favoriteIds,
  currentSongId,
  isPlaying,
  multiArtistSupport = true,
  artistSeparators = DEFAULT_ARTIST_SEPARATORS,
  onUpdateProfile,
  onClose,
  onPlaySong,
  onPlayNext,
  onToggleFavorite,
  onAddToPlaylist,
  onGoToArtist,
  onGoToAlbum,
  onDeleteSong,
  onNotify,
}: ProfileViewProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const isFav = (id: string) => favoriteIds.includes(id);

  useEffect(() => {
    setDraftName(profile.name);
  }, [profile.name]);

  useEffect(() => {
    if (editingName) {
      const raf = window.requestAnimationFrame(() => {
        nameInputRef.current?.focus();
        nameInputRef.current?.select();
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [editingName]);

  const totalPlays = useMemo(
    () => songs.reduce((sum, s) => sum + (playCounts[s.id] ?? 0), 0),
    [songs, playCounts]
  );

  const topSongs = useMemo(() => {
    return [...songs]
      .sort((a, b) => (playCounts[b.id] ?? 0) - (playCounts[a.id] ?? 0))
      .slice(0, 6);
  }, [songs, playCounts]);

  const topArtists = useMemo(() => {
    const totalsById = new Map<string, number>();
    const artistByKey = new Map<string, Artist>();
    artists.forEach((artist) => artistByKey.set(toTagKey(artist.name), artist));

    songs.forEach((s) => {
      const count = playCounts[s.id] ?? 0;
      if (count <= 0) return;

      const names = getSongArtistNames(s, multiArtistSupport, artistSeparators);
      const credited = new Set<string>();
      for (const name of names) {
        const matched = artistByKey.get(toTagKey(name));
        if (matched && !credited.has(matched.id)) {
          credited.add(matched.id);
          totalsById.set(matched.id, (totalsById.get(matched.id) ?? 0) + count);
        }
      }
      if (credited.size === 0) {
        totalsById.set(s.artistId, (totalsById.get(s.artistId) ?? 0) + count);
      }
    });

    return [...artists]
      .map((artist) => ({ artist, plays: totalsById.get(artist.id) ?? 0 }))
      .sort((a, b) => b.plays - a.plays || a.artist.name.localeCompare(b.artist.name, 'es'))
      .slice(0, 6);
  }, [songs, artists, playCounts, multiArtistSupport, artistSeparators]);

  const topAlbums = useMemo(() => {
    const totalsById = new Map<string, number>();
    const albumByKey = new Map<string, Album>();
    albums.forEach((album) => albumByKey.set(toTagKey(album.title), album));

    songs.forEach((s) => {
      const count = playCounts[s.id] ?? 0;
      if (count <= 0) return;

      const titles = getSongAlbumNames(s, multiArtistSupport);
      const credited = new Set<string>();
      for (const title of titles) {
        const matched = albumByKey.get(toTagKey(title));
        if (matched && !credited.has(matched.id)) {
          credited.add(matched.id);
          totalsById.set(matched.id, (totalsById.get(matched.id) ?? 0) + count);
        }
      }
      if (credited.size === 0) {
        totalsById.set(s.albumId, (totalsById.get(s.albumId) ?? 0) + count);
      }
    });

    return [...albums]
      .map((album) => ({ album, plays: totalsById.get(album.id) ?? 0 }))
      .sort((a, b) => b.plays - a.plays || a.album.title.localeCompare(b.album.title, 'es'))
      .slice(0, 6);
  }, [songs, albums, playCounts, multiArtistSupport]);

  const commitName = () => {
    const cleaned = draftName.trim();
    if (!cleaned) {
      setDraftName(profile.name);
      setEditingName(false);
      return;
    }
    if (cleaned !== profile.name) {
      onUpdateProfile({ name: cleaned });
      onNotify('Nombre actualizado');
    }
    setEditingName(false);
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Selecciona una imagen válida');
      return;
    }
    try {
      const dataUrl = await compressAvatarToDataUrl(file);
      onUpdateProfile({ avatarDataUrl: dataUrl });
      onNotify('Foto de perfil actualizada');
    } catch {
      onNotify('No se pudo cargar la imagen');
    }
  };

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <motion.div
      key="profile-page"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-9 pb-8"
    >
      {/* Back button */}
      <div>
        <button
          type="button"
          onClick={onClose}
          className="ui-glass-pill inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-highest)] active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver</span>
        </button>
      </div>

      {/* Profile Hero: Avatar (left) + Editable Name (right, aligned with photo) */}
      <section
        aria-label="Información de perfil"
        className="flex flex-row items-center gap-5 rounded-[32px] bg-[var(--md-surface-container-low)] p-5 sm:gap-7 sm:p-7"
      >
        <div className="relative shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Cambiar foto de perfil"
            title="Cambiar foto de perfil"
            className="group relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] ring-2 ring-[var(--md-outline-variant)]/40 transition-transform active:scale-95 sm:h-28 sm:w-28"
          >
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={`Foto de ${profile.name}`}
                className="h-full w-full object-cover"
              />
            ) : initials ? (
              <span className="font-display text-3xl font-bold sm:text-4xl">
                {initials}
              </span>
            ) : (
              <UserRound className="h-10 w-10 sm:h-12 sm:w-12" />
            )}

            <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="h-6 w-6" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Subir foto de perfil"
            className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] ring-2 ring-[var(--md-surface-container-low)] transition-transform hover:brightness-105 active:scale-90"
          >
            <Camera className="h-4 w-4" />
          </button>

          {profile.avatarDataUrl && (
            <button
              type="button"
              onClick={() => {
                onUpdateProfile({ avatarDataUrl: null });
                onNotify('Foto de perfil eliminada');
              }}
              aria-label="Quitar foto de perfil"
              title="Quitar foto"
              className="absolute -left-1 bottom-0 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--md-surface-container-highest)] text-[var(--md-on-surface-variant)] ring-2 ring-[var(--md-surface-container-low)] transition-colors hover:text-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1">
          {editingName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitName();
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                ref={nameInputRef}
                type="text"
                maxLength={40}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setDraftName(profile.name);
                    setEditingName(false);
                  }
                }}
                aria-label="Nombre de perfil"
                className="font-display min-w-0 flex-1 rounded-2xl bg-[var(--md-surface-container-highest)] px-3.5 py-2 text-[22px] font-bold text-[var(--md-on-surface)] focus:outline-2 focus:outline-[var(--md-primary)] sm:max-w-xs sm:text-[26px]"
              />
              <button
                type="submit"
                aria-label="Guardar nombre"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] transition-transform active:scale-95"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftName(profile.name);
                  setEditingName(false);
                }}
                aria-label="Cancelar"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--md-surface-container-highest)] text-[var(--md-on-surface-variant)] transition-colors hover:text-[var(--md-on-surface)]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2">
              <h1
                onClick={() => setEditingName(true)}
                className="font-display cursor-pointer truncate text-[26px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] hover:text-[var(--md-primary)] sm:text-[34px]"
              >
                {profile.name}
              </h1>
              <button
                type="button"
                onClick={() => setEditingName(true)}
                aria-label="Editar nombre"
                title="Editar nombre"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] active:scale-95"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </div>
          )}

          <p className="mt-1.5 text-sm font-medium tabular-nums text-[var(--md-on-surface-variant)]">
            <span>{totalPlays} reproducciones</span>
            <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
            <span>{favoriteIds.length} favoritos</span>
          </p>
        </div>
      </section>

      {/* 1. Canciones más reproducidas */}
      <section aria-labelledby="profile-top-songs">
        <div className="mb-4">
          <h2
            id="profile-top-songs"
            className="font-display text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]"
          >
            Canciones más reproducidas
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-1.5 lg:grid-cols-2 lg:gap-x-6">
          {topSongs.map((song, idx) => {
            const active = currentSongId === song.id;
            const plays = playCounts[song.id] ?? 0;
            return (
              <div
                key={song.id}
                onClick={() => onPlaySong(song, topSongs)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPlaySong(song, topSongs);
                  }
                }}
                className={cn(
                  'group flex cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]',
                  active
                    ? 'bg-[var(--md-secondary-container)]/80'
                    : 'hover:bg-[var(--md-surface-container)]'
                )}
              >
                <div className="flex w-6 shrink-0 items-center justify-center">
                  {active ? (
                    <PlayingBars isPlaying={isPlaying} />
                  ) : (
                    <span className="tabular-nums text-sm font-semibold text-[var(--md-on-surface-variant)]">
                      {idx + 1}
                    </span>
                  )}
                </div>

                <ArtworkImage
                  src={song.coverUrl}
                  alt={song.title}
                  palette={song.palette}
                  cropBorder={song.cropBorder}
                  className="h-12 w-12 shrink-0 rounded-xl"
                />

                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'truncate text-[14px] font-semibold',
                      active ? 'text-[var(--md-primary)]' : 'text-[var(--md-on-surface)]'
                    )}
                  >
                    {song.title}
                  </p>
                  <p className="truncate text-[12px] text-[var(--md-on-surface-variant)]">
                    <span>{song.artistName}</span>
                    <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                    <span className="tabular-nums">{formatPlays(plays)}</span>
                    <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                    <span className="tabular-nums">{formatDuration(song.duration)}</span>
                  </p>
                </div>

                <button
                  type="button"
                  aria-label={isFav(song.id) ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(song.id);
                  }}
                  className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] sm:flex"
                >
                  <Heart
                    className={cn(
                      'h-4 w-4',
                      isFav(song.id) && 'fill-[var(--md-primary)] text-[var(--md-primary)]'
                    )}
                  />
                </button>

                <TrackMenu
                  song={song}
                  isFavorite={isFav(song.id)}
                  onPlay={() => onPlaySong(song, topSongs)}
                  onPlayNext={() => onPlayNext(song)}
                  onToggleFavorite={() => onToggleFavorite(song.id)}
                  onAddToPlaylist={() => onAddToPlaylist(song)}
                  onGoToAlbum={() => onGoToAlbum(song.albumId)}
                  onGoToArtist={() => onGoToArtist(song.artistId)}
                  onDeleteSong={() => onDeleteSong(song)}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Artistas más escuchados */}
      <section aria-labelledby="profile-top-artists">
        <div className="mb-4">
          <h2
            id="profile-top-artists"
            className="font-display text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]"
          >
            Artistas más escuchados
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {topArtists.map(({ artist, plays }, idx) => (
            <button
              key={artist.id}
              type="button"
              onClick={() => onGoToArtist(artist.id)}
              className="group flex flex-col items-center rounded-[26px] bg-[var(--md-surface-container-low)] p-3 text-center transition-colors hover:bg-[var(--md-surface-container)]"
            >
              <div className="relative w-full max-w-[140px]">
                <ArtworkImage
                  src={artist.imageUrl}
                  alt={artist.name}
                  palette={artist.palette}
                  cropBorder={artist.cropBorder}
                  className="aspect-square w-full rounded-full"
                  imgClassName="group-hover:scale-105"
                />
                <span className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--md-surface-container-highest)] text-[11px] font-bold tabular-nums text-[var(--md-on-surface)] ring-2 ring-[var(--md-surface-container-low)]">
                  {idx + 1}
                </span>
              </div>
              <p className="font-display mt-3 w-full truncate text-[14px] font-semibold text-[var(--md-on-surface)]">
                {artist.name}
              </p>
              <p className="mt-0.5 truncate text-[12px] tabular-nums text-[var(--md-on-surface-variant)]">
                {formatPlays(plays)}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Álbumes más escuchados */}
      <section aria-labelledby="profile-top-albums">
        <div className="mb-4">
          <h2
            id="profile-top-albums"
            className="font-display text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]"
          >
            Álbumes más escuchados
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {topAlbums.map(({ album, plays }, idx) => (
            <button
              key={album.id}
              type="button"
              onClick={() => onGoToAlbum(album.id)}
              className="group flex flex-col rounded-[26px] bg-[var(--md-surface-container-low)] p-2.5 text-left transition-colors hover:bg-[var(--md-surface-container)]"
            >
              <div className="relative w-full">
                <ArtworkImage
                  src={album.coverUrl}
                  alt={album.title}
                  palette={album.palette}
                  cropBorder={album.cropBorder}
                  className="aspect-square w-full rounded-[18px]"
                  imgClassName="group-hover:scale-105"
                />
                <span className="absolute left-2 top-2 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-black/55 px-1.5 text-[11px] font-bold tabular-nums text-white backdrop-blur-sm">
                  #{idx + 1}
                </span>
              </div>
              <p className="font-display mt-3 w-full truncate text-[14px] font-semibold text-[var(--md-on-surface)]">
                {album.title}
              </p>
              <p className="mt-0.5 w-full truncate text-[12px] text-[var(--md-on-surface-variant)]">
                {album.artistName} ·{' '}
                <span className="tabular-nums">{formatPlays(plays)}</span>
              </p>
            </button>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
