import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Disc3,
  Eye,
  EyeOff,
  Globe,
  Home,
  ListMusic,
  Monitor,
  Moon,
  Music2,
  Palette,
  PlayCircle,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  AccentMode,
  AppSettings,
  DEFAULT_ARTIST_SEPARATORS,
  DEFAULT_HOME_SECTIONS,
  DEFAULT_NAV_ITEMS,
  HomeSectionId,
  LanguageMode,
  PlayerBgMode,
  TabId,
  ThemeMode,
} from '@/src/types/music';
import { PALETTE_LIST } from '@/src/data/palettes';
import { cn } from '@/src/utils/format';

interface SettingsViewProps {
  settings: AppSettings;
  isDark: boolean;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onResetAll: () => void;
  onClose: () => void;
}

const TAB_META: Record<TabId, { label: string; Icon: typeof Home }> = {
  inicio: { label: 'Inicio', Icon: Home },
  musica: { label: 'Música', Icon: Music2 },
  artistas: { label: 'Artistas', Icon: Users },
  albumes: { label: 'Álbumes', Icon: Disc3 },
  playlist: { label: 'Playlist', Icon: ListMusic },
};

const HOME_SECTION_LABELS: Record<HomeSectionId, string> = {
  moods: 'Según tu ánimo o actividad',
  recommendations: 'Recomendaciones para ti',
  'recently-added': 'Agregados recientemente',
  'recently-played': 'Escuchados recientemente',
  'my-playlists': 'Mis Playlist',
  'most-played': 'Más escuchados',
};

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]',
        checked
          ? 'border-[var(--md-primary)] bg-[var(--md-primary)]'
          : 'border-[var(--md-outline)] bg-[var(--md-surface-container-highest)]'
      )}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={cn(
          'flex h-5 w-5 items-center justify-center rounded-full shadow-sm transition-all',
          checked
            ? 'ml-[24px] h-6 w-6 bg-[var(--md-on-primary)] text-[var(--md-primary)]'
            : 'ml-[3px] bg-[var(--md-outline)]'
        )}
      >
        {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </motion.span>
    </button>
  );
}

export function SettingsView({
  settings,
  isDark,
  onUpdate,
  onResetAll,
  onClose,
}: SettingsViewProps) {
  const [query, setQuery] = useState('');
  const [newSeparator, setNewSeparator] = useState('');
  const normalizedQuery = query.trim().toLowerCase();

  const matches = (...keywords: string[]) => {
    if (!normalizedQuery) return true;
    return keywords.some((k) => k.toLowerCase().includes(normalizedQuery));
  };

  // Visibility checks per option & section so search filters accurately
  const showTheme = matches('apariencia', 'modo claro', 'modo oscuro', 'tema', 'sistema', 'oscuro', 'claro', 'noche', 'dia');
  const showPureBlack =
    isDark && matches('apariencia', 'negro puro', 'oled', 'negro', 'oscuro', 'fondo negro', 'puro');
  const showAccent = matches(
    'apariencia',
    'color',
    'acento',
    'dinamico',
    'default',
    'terracota',
    'marea',
    'olivo',
    'ciruela',
    'ocre',
    'cobalto',
    'monocromatico',
    'monocromo',
    'blanco y negro',
    'gris'
  );
  const showUiBlur = matches(
    'apariencia',
    'desenfoque',
    'inteligente',
    'blur',
    'transparencia',
    'cristal',
    'solido',
    'solidos',
    'barra',
    'menus',
    'pildoras'
  );
  const showReduceMotion = matches('apariencia', 'animaciones', 'movimiento', 'reducir', 'transiciones');
  const showAppearanceSection =
    showTheme || showPureBlack || showAccent || showUiBlur || showReduceMotion;

  const showPlayerBg = matches(
    'reproduccion',
    'fondo',
    'reproductor',
    'default',
    'coloreado',
    'degradado',
    'gradiente',
    'desenfoque',
    'blur',
    'caratula',
    'reproduciendo ahora'
  );
  const showHideVol = matches('reproduccion', 'volumen', 'ocultar', 'barra de volumen', 'sonido');
  const showAutoplay = matches('reproduccion', 'automatica', 'siguiente', 'cola', 'continuo', 'autoplay');
  const showShortcuts = matches('reproduccion', 'atajos', 'teclado', 'espacio', 'pausa');
  const showMultiArtist = matches('reproduccion', 'varios artistas', 'multiples artistas', 'etiquetas', 'album', 'artistas', 'separar');
  const showArtistSeparators = matches('reproduccion', 'simbolos', 'separadores', 'separar artistas', 'artistas', 'coma', 'ampersand', 'personalizados');
  const showPlaybackSection =
    showPlayerBg ||
    showHideVol ||
    showAutoplay ||
    showShortcuts ||
    showMultiArtist ||
    showArtistSeparators;

  const showNavEditor = matches('personalizacion', 'barra', 'navegacion', 'pestañas', 'mover', 'ocultar', 'orden', 'inicio', 'musica', 'artistas', 'albumes', 'playlist');
  const showHomeEditor = matches('personalizacion', 'editar inicio', 'inicio', 'secciones', 'apartados', 'orden', 'animo', 'recomendaciones', 'agregados', 'escuchados', 'playlists', 'mas escuchados');
  const showNavLabels = matches('personalizacion', 'etiquetas', 'texto', 'nombres', 'barra inferior', 'iconos');
  const showCustomSection = showNavEditor || showHomeEditor || showNavLabels;

  const showLanguage = matches('idioma', 'lenguaje', 'automatico', 'español', 'spanish', 'language');
  const showLanguageSection = showLanguage;

  const hasAnyResult =
    showAppearanceSection || showPlaybackSection || showCustomSection || showLanguageSection;

  const visibleCount = useMemo(
    () => settings.navItems.filter((item) => item.visible).length,
    [settings.navItems]
  );

  const visibleHomeCount = useMemo(
    () => settings.homeSections.filter((s) => s.visible).length,
    [settings.homeSections]
  );

  const moveHomeSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= settings.homeSections.length) return;
    const next = [...settings.homeSections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onUpdate({ homeSections: next });
  };

  const toggleHomeSectionVisibility = (id: HomeSectionId) => {
    const current = settings.homeSections.find((s) => s.id === id);
    if (!current) return;
    if (current.visible && visibleHomeCount <= 1) return;
    onUpdate({
      homeSections: settings.homeSections.map((s) =>
        s.id === id ? { ...s, visible: !s.visible } : s
      ),
    });
  };

  const moveNavItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= settings.navItems.length) return;
    const next = [...settings.navItems];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onUpdate({ navItems: next });
  };

  const toggleNavVisibility = (id: TabId) => {
    const current = settings.navItems.find((item) => item.id === id);
    if (!current) return;
    // Always keep at least 2 tabs visible for safe navigation
    if (current.visible && visibleCount <= 2) return;
    onUpdate({
      navItems: settings.navItems.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item
      ),
    });
  };

  const themeOptions: { id: ThemeMode; label: string; Icon: typeof Sun }[] = [
    { id: 'system', label: 'Auto', Icon: Monitor },
    { id: 'light', label: 'Claro', Icon: Sun },
    { id: 'dark', label: 'Oscuro', Icon: Moon },
  ];

  const playerBgOptions: { id: PlayerBgMode; label: string; previewStyle: string; blurred?: boolean }[] = [
    {
      id: 'default',
      label: 'Default',
      previewStyle:
        'radial-gradient(circle at 50% 0%, var(--md-glow), var(--md-surface-container-highest) 75%)',
    },
    {
      id: 'colored',
      label: 'Coloreado',
      previewStyle:
        'color-mix(in srgb, var(--md-primary) 88%, #000000)',
    },
    {
      id: 'gradient',
      label: 'Degradado',
      previewStyle:
        'linear-gradient(to bottom, var(--md-primary) 0%, color-mix(in srgb, var(--md-primary) 42%, #000000) 48%, #000000 100%)',
    },
    {
      id: 'blur',
      label: 'Desenfoque',
      blurred: true,
      previewStyle:
        'radial-gradient(circle at 30% 35%, color-mix(in srgb, var(--md-primary) 85%, transparent), transparent 62%), radial-gradient(circle at 72% 62%, color-mix(in srgb, var(--md-tertiary) 75%, transparent), transparent 62%), #111114',
    },
  ];

  const languageOptions: { id: LanguageMode; label: string; desc: string }[] = [
    { id: 'auto', label: 'Automático', desc: 'Usar el idioma del navegador' },
    { id: 'es', label: 'Español', desc: 'Interfaz fijada en español' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto max-w-3xl space-y-7 pb-10"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Volver"
          className="ui-glass-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-highest)] active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-display text-[30px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] sm:text-[36px]">
            Ajustes
          </h1>
          <p className="text-sm text-[var(--md-on-surface-variant)]">
            Personaliza la apariencia, reproducción y navegación
          </p>
        </div>
      </div>

      {/* Top Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[var(--md-on-surface-variant)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar en ajustes..."
          aria-label="Buscar en ajustes"
          className="ui-glass-pill w-full rounded-full py-3.5 pl-11 pr-11 text-[15px] text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/65 focus:outline-2 focus:outline-[var(--md-primary)] md-theme-transition"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {!hasAnyResult && (
        <div className="rounded-[28px] bg-[var(--md-surface-container-low)] px-6 py-14 text-center">
          <p className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
            Sin resultados para “{query}”
          </p>
          <p className="mt-1 text-sm text-[var(--md-on-surface-variant)]">
            Prueba buscando “oscuro”, “acento”, “volumen”, “degradado”, “barra” o “idioma”.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-4 rounded-full bg-[var(--md-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--md-on-primary)]"
          >
            Ver todos los ajustes
          </button>
        </div>
      )}

      {/* 1. Apariencia */}
      {showAppearanceSection && (
        <section aria-labelledby="settings-apariencia" className="space-y-3">
          <div className="flex items-center gap-2.5 px-1">
            <Palette className="h-5 w-5 text-[var(--md-primary)]" />
            <h2
              id="settings-apariencia"
              className="font-display text-xl font-bold tracking-tight text-[var(--md-on-surface)]"
            >
              Apariencia
            </h2>
          </div>

          <div className="divide-y divide-[var(--md-outline-variant)]/35 overflow-hidden rounded-[28px] bg-[var(--md-surface-container-low)] md-theme-transition">
            {showTheme && (
              <div className="p-5">
                <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                  Tema
                </p>
                <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                  Elige entre modo claro, oscuro o automático según el sistema
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-full bg-[var(--md-surface-container-high)] p-1">
                  {themeOptions.map(({ id, label, Icon }) => {
                    const active = settings.themeMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdate({ themeMode: id })}
                        aria-pressed={active}
                        className={cn(
                          'relative flex min-h-[42px] items-center justify-center gap-2 rounded-full px-3 text-sm font-medium transition-colors',
                          active
                            ? 'text-[var(--md-on-primary-container)] font-semibold'
                            : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="settings-theme-pill"
                            transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-[var(--md-primary-container)]"
                          />
                        )}
                        <Icon className="relative z-10 h-4 w-4 shrink-0" />
                        <span className="relative z-10 whitespace-nowrap">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {showPureBlack && (
              <div className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                    Negro puro
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                    Usa un fondo negro absoluto (#000000) ideal para pantallas OLED
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.pureBlack}
                  onChange={(pureBlack) => onUpdate({ pureBlack })}
                  label="Negro puro"
                />
              </div>
            )}

            {showAccent && (
              <div className="p-5">
                <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                  Color de acento
                </p>
                <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                  Default extrae el color real de la carátula de álbumes y temas importados
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onUpdate({ accentMode: 'dynamic' })}
                    aria-pressed={settings.accentMode === 'dynamic'}
                    className={cn(
                      'inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors',
                      settings.accentMode === 'dynamic'
                        ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold ring-2 ring-[var(--md-primary)]'
                        : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                    )}
                  >
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span className="whitespace-nowrap">Default</span>
                  </button>

                  {PALETTE_LIST.map((preset) => {
                    const active = settings.accentMode === preset.id;
                    const isMono = preset.id === 'monocromo';
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onUpdate({ accentMode: preset.id as AccentMode })}
                        aria-label={`Color ${preset.label}`}
                        aria-pressed={active}
                        title={preset.label}
                        className={cn(
                          'flex h-[42px] w-[42px] items-center justify-center rounded-full transition-transform active:scale-90',
                          isMono && !active && 'ring-1 ring-[var(--md-outline-variant)]',
                          active &&
                            'ring-2 ring-[var(--md-on-surface)] ring-offset-2 ring-offset-[var(--md-surface-container-low)]'
                        )}
                        style={{
                          background: isMono
                            ? 'linear-gradient(135deg, #18181B 50%, #E4E4E7 50%)'
                            : preset.swatch,
                        }}
                      >
                        {active &&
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
            )}

            {showUiBlur && (
              <div className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                    Desenfoque inteligente
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                    Muestra el fondo desenfocado en barras, menús flotantes y píldoras; desactívalo para volverlos sólidos
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.uiBlur}
                  onChange={(uiBlur) => onUpdate({ uiBlur })}
                  label="Desenfoque inteligente"
                />
              </div>
            )}

            {showReduceMotion && (
              <div className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                    Reducir animaciones
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                    Minimiza los efectos de movimiento en toda la aplicación
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.reduceMotion}
                  onChange={(reduceMotion) => onUpdate({ reduceMotion })}
                  label="Reducir animaciones"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. Reproducción */}
      {showPlaybackSection && (
        <section aria-labelledby="settings-reproduccion" className="space-y-3">
          <div className="flex items-center gap-2.5 px-1">
            <PlayCircle className="h-5 w-5 text-[var(--md-primary)]" />
            <h2
              id="settings-reproduccion"
              className="font-display text-xl font-bold tracking-tight text-[var(--md-on-surface)]"
            >
              Reproducción
            </h2>
          </div>

          <div className="divide-y divide-[var(--md-outline-variant)]/35 overflow-hidden rounded-[28px] bg-[var(--md-surface-container-low)] md-theme-transition">
            {showPlayerBg && (
              <div className="p-5">
                <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                  Fondo del reproductor
                </p>
                <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                  Cambia el estilo visual del fondo en Reproduciendo ahora
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {playerBgOptions.map((opt) => {
                    const active = settings.playerBgMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdate({ playerBgMode: opt.id })}
                        aria-pressed={active}
                        className={cn(
                          'group flex flex-col items-center rounded-[22px] p-2.5 transition-all',
                          active
                            ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] ring-2 ring-[var(--md-primary)]'
                            : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                        )}
                      >
                        <span className="relative h-14 w-full overflow-hidden rounded-[14px] border border-black/5 dark:border-white/10">
                          <span
                            className={cn(
                              'block h-full w-full',
                              opt.blurred && 'scale-110 blur-[3px]'
                            )}
                            style={{ background: opt.previewStyle }}
                          />
                        </span>
                        <span className="mt-2 whitespace-nowrap text-xs font-semibold">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {showHideVol && (
              <div className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                    Ocultar barra de volumen
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                    Oculta el control deslizante de volumen en Reproduciendo ahora
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.hideVolumeBar}
                  onChange={(hideVolumeBar) => onUpdate({ hideVolumeBar })}
                  label="Ocultar barra de volumen"
                />
              </div>
            )}

            {showAutoplay && (
              <div className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                    Reproducción continua
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                    Continúa con la siguiente canción automáticamente al finalizar
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.autoplayNext}
                  onChange={(autoplayNext) => onUpdate({ autoplayNext })}
                  label="Reproducción continua"
                />
              </div>
            )}

            {showShortcuts && (
              <div className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                    Atajos de teclado
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                    Usa la barra espaciadora para pausar o reanudar la música
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.keyboardShortcuts}
                  onChange={(keyboardShortcuts) => onUpdate({ keyboardShortcuts })}
                  label="Atajos de teclado"
                />
              </div>
            )}

            {showMultiArtist && (
              <div className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                    Soporte para varios artistas
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                    Separa etiquetas de artista y álbum con los separadores (, &amp; ;)
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.multiArtistSupport}
                  onChange={(multiArtistSupport) => onUpdate({ multiArtistSupport })}
                  label="Soporte para varios artistas"
                />
              </div>
            )}

            {showArtistSeparators && (
              <div className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                      Símbolos para separar artistas
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                      Añade o quita símbolos personalizados para separar artistas
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdate({ artistSeparators: DEFAULT_ARTIST_SEPARATORS })}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-surface-container-high)] px-3 py-1.5 text-xs font-medium text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restablecer</span>
                  </button>
                </div>

                {/* Current separator chips */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  {settings.artistSeparators.length === 0 ? (
                    <span className="text-xs italic text-[var(--md-on-surface-variant)]">
                      No hay símbolos activos. Añade uno abajo o restablece los predeterminados.
                    </span>
                  ) : (
                    settings.artistSeparators.map((sep) => (
                      <span
                        key={sep}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-secondary-container)] py-1 pl-3 pr-1.5 text-xs font-semibold text-[var(--md-on-secondary-container)]"
                      >
                        <span className="font-mono text-[13px]">{sep}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdate({
                              artistSeparators: settings.artistSeparators.filter(
                                (item) => item !== sep
                              ),
                            })
                          }
                          aria-label={`Quitar símbolo ${sep}`}
                          className="flex h-5 w-5 items-center justify-center rounded-full text-[var(--md-on-secondary-container)]/75 transition-colors hover:bg-black/10 hover:text-[var(--md-on-secondary-container)] dark:hover:bg-white/15"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {/* Add custom separator form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = newSeparator.trim();
                    if (!trimmed) return;
                    const exists = settings.artistSeparators.some(
                      (item) => item.toLowerCase() === trimmed.toLowerCase()
                    );
                    if (!exists) {
                      onUpdate({
                        artistSeparators: [...settings.artistSeparators, trimmed],
                      });
                    }
                    setNewSeparator('');
                  }}
                  className="mt-3.5 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={newSeparator}
                    maxLength={16}
                    onChange={(e) => setNewSeparator(e.target.value)}
                    placeholder="Ej. /, +, feat., vs"
                    aria-label="Nuevo símbolo separador de artistas"
                    className="min-w-0 flex-1 rounded-full bg-[var(--md-surface-container-high)] px-4 py-2 text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/70 focus:outline-2 focus:outline-[var(--md-primary)] sm:max-w-[240px]"
                  />
                  <button
                    type="submit"
                    disabled={!newSeparator.trim()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--md-primary)] px-4 py-2 text-xs font-semibold text-[var(--md-on-primary)] transition-transform hover:brightness-105 active:scale-95 disabled:opacity-45"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Añadir</span>
                  </button>
                </form>

                {!settings.multiArtistSupport && (
                  <p className="mt-2.5 text-[11px] font-medium text-[var(--md-on-surface-variant)]/85">
                    Activa “Soporte para varios artistas” arriba para aplicar estos símbolos.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. Personalización */}
      {showCustomSection && (
        <section aria-labelledby="settings-personalizacion" className="space-y-3">
          <div className="flex items-center gap-2.5 px-1">
            <SlidersHorizontal className="h-5 w-5 text-[var(--md-primary)]" />
            <h2
              id="settings-personalizacion"
              className="font-display text-xl font-bold tracking-tight text-[var(--md-on-surface)]"
            >
              Personalización
            </h2>
          </div>

          <div className="divide-y divide-[var(--md-outline-variant)]/35 overflow-hidden rounded-[28px] bg-[var(--md-surface-container-low)] md-theme-transition">
            {showNavEditor && (
              <div className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                      Editar barra de navegación
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                      Reordena u oculta pestañas de la barra inferior flotante (mínimo 2 visibles)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdate({ navItems: DEFAULT_NAV_ITEMS })}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-surface-container-high)] px-3 py-1.5 text-xs font-medium text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restablecer</span>
                  </button>
                </div>

                <div className="mt-4 space-y-2">
                  {settings.navItems.map((item, idx) => {
                    const meta = TAB_META[item.id];
                    const Icon = meta.Icon;
                    const disableHide = item.visible && visibleCount <= 2;

                    return (
                      <motion.div
                        layout
                        key={item.id}
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className={cn(
                          'flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 transition-colors',
                          item.visible
                            ? 'bg-[var(--md-surface-container-high)]'
                            : 'bg-[var(--md-surface-container)]/60 opacity-65'
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="truncate text-sm font-semibold text-[var(--md-on-surface)]">
                            {meta.label}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveNavItem(idx, -1)}
                            aria-label={`Mover ${meta.label} arriba`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] disabled:opacity-30"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            disabled={idx === settings.navItems.length - 1}
                            onClick={() => moveNavItem(idx, 1)}
                            aria-label={`Mover ${meta.label} abajo`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] disabled:opacity-30"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            disabled={disableHide}
                            onClick={() => toggleNavVisibility(item.id)}
                            aria-label={
                              item.visible
                                ? `Ocultar ${meta.label}`
                                : `Mostrar ${meta.label}`
                            }
                            title={
                              disableHide
                                ? 'Mantén al menos 2 pestañas visibles'
                                : item.visible
                                  ? 'Ocultar pestaña'
                                  : 'Mostrar pestaña'
                            }
                            className={cn(
                              'flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:opacity-35',
                              item.visible
                                ? 'text-[var(--md-primary)] hover:bg-[var(--md-primary-container)]/50'
                                : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)]'
                            )}
                          >
                            {item.visible ? (
                              <Eye className="h-4 w-4" />
                            ) : (
                              <EyeOff className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

            {showHomeEditor && (
              <div className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                      Editar Inicio
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                      Reordena u oculta los apartados debajo de Destacado para ti
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdate({ homeSections: DEFAULT_HOME_SECTIONS })}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-surface-container-high)] px-3 py-1.5 text-xs font-medium text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restablecer</span>
                  </button>
                </div>

                <div className="mt-4 space-y-2">
                  {settings.homeSections.map((sec, idx) => {
                    const label = HOME_SECTION_LABELS[sec.id] ?? sec.id;
                    const disableHide = sec.visible && visibleHomeCount <= 1;

                    return (
                      <motion.div
                        layout
                        key={sec.id}
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className={cn(
                          'flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 transition-colors',
                          sec.visible
                            ? 'bg-[var(--md-surface-container-high)]'
                            : 'bg-[var(--md-surface-container)]/60 opacity-65'
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--md-primary-container)] text-xs font-bold tabular-nums text-[var(--md-on-primary-container)]">
                            {idx + 1}
                          </span>
                          <span className="truncate text-sm font-semibold text-[var(--md-on-surface)]">
                            {label}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveHomeSection(idx, -1)}
                            aria-label={`Mover ${label} arriba`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] disabled:opacity-30"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            disabled={idx === settings.homeSections.length - 1}
                            onClick={() => moveHomeSection(idx, 1)}
                            aria-label={`Mover ${label} abajo`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] disabled:opacity-30"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            disabled={disableHide}
                            onClick={() => toggleHomeSectionVisibility(sec.id)}
                            aria-label={sec.visible ? `Ocultar ${label}` : `Mostrar ${label}`}
                            className={cn(
                              'flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:opacity-35',
                              sec.visible
                                ? 'text-[var(--md-primary)] hover:bg-[var(--md-primary-container)]/50'
                                : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)]'
                            )}
                          >
                            {sec.visible ? (
                              <Eye className="h-4 w-4" />
                            ) : (
                              <EyeOff className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

            {showNavLabels && (
              <div className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                    Etiquetas en barra de navegación
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                    Muestra el nombre debajo de cada icono en la barra inferior
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.showNavLabels}
                  onChange={(showNavLabels) => onUpdate({ showNavLabels })}
                  label="Etiquetas en barra de navegación"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. Idioma */}
      {showLanguageSection && (
        <section aria-labelledby="settings-idioma" className="space-y-3">
          <div className="flex items-center gap-2.5 px-1">
            <Globe className="h-5 w-5 text-[var(--md-primary)]" />
            <h2
              id="settings-idioma"
              className="font-display text-xl font-bold tracking-tight text-[var(--md-on-surface)]"
            >
              Idioma
            </h2>
          </div>

          <div className="divide-y divide-[var(--md-outline-variant)]/35 overflow-hidden rounded-[28px] bg-[var(--md-surface-container-low)] md-theme-transition">
            {languageOptions.map((opt) => {
              const active = settings.language === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdate({ language: opt.id })}
                  aria-pressed={active}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-[var(--md-surface-container)]"
                >
                  <div>
                    <p className="text-[15px] font-semibold text-[var(--md-on-surface)]">
                      {opt.label}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                      {opt.desc}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                      active
                        ? 'border-[var(--md-primary)] bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                        : 'border-[var(--md-outline)]'
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Reset All Footer */}
      {!normalizedQuery && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restablecer todos los ajustes</span>
          </button>
        </div>
      )}
    </motion.div>
  );
}
