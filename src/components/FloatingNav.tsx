import { motion } from 'framer-motion';
import { Disc3, Home, ListMusic, Music2, Users } from 'lucide-react';
import { NavItemConfig, TabId } from '@/src/types/music';
import { cn } from '@/src/utils/format';

interface FloatingNavProps {
  activeTab: TabId;
  navItems: NavItemConfig[];
  showLabels?: boolean;
  onSelectTab: (tab: TabId) => void;
}

const NAV_META: Record<TabId, { label: string; Icon: typeof Home }> = {
  inicio: { label: 'Inicio', Icon: Home },
  musica: { label: 'Música', Icon: Music2 },
  artistas: { label: 'Artistas', Icon: Users },
  albumes: { label: 'Álbumes', Icon: Disc3 },
  playlist: { label: 'Playlist', Icon: ListMusic },
};

export function FloatingNav({
  activeTab,
  navItems,
  showLabels = true,
  onSelectTab,
}: FloatingNavProps) {
  const visibleItems = navItems.filter((item) => item.visible);

  return (
    <nav
      aria-label="Navegación principal"
      className="ui-glass-bar pointer-events-auto mx-auto w-full max-w-[460px] rounded-full border px-2 py-1.5 md-theme-transition"
    >
      <div
        className="grid items-center gap-0.5"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, visibleItems.length)}, minmax(0, 1fr))`,
        }}
      >
        {visibleItems.map(({ id }) => {
          const meta = NAV_META[id];
          if (!meta) return null;
          const { label, Icon } = meta;
          const isActive = activeTab === id;

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex flex-col items-center justify-center rounded-full px-1 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]',
                showLabels ? 'min-h-[48px]' : 'min-h-[44px]',
                isActive
                  ? 'text-[var(--md-on-primary-container)]'
                  : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
              )}
            >
              <span
                className={cn(
                  'relative flex items-center justify-center',
                  showLabels ? 'h-7 w-12' : 'h-9 w-12'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="floating-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[var(--md-primary-container)]"
                  />
                )}
                <Icon
                  className="relative z-10 h-[19px] w-[19px] transition-transform duration-200"
                  strokeWidth={isActive ? 2.4 : 1.85}
                />
              </span>
              {showLabels && (
                <span
                  className={cn(
                    'relative z-10 mt-0.5 whitespace-nowrap leading-none tracking-[-0.01em] transition-all',
                    isActive ? 'font-semibold' : 'font-medium'
                  )}
                >
                  {label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
