import { motion } from 'framer-motion';
import { List } from 'lucide-react';
import { GridColumns, ViewMode } from '@/src/types/music';
import { cn } from '@/src/utils/format';

interface ViewModeToggleProps {
  mode: ViewMode;
  columns: GridColumns;
  onChangeMode: (mode: ViewMode) => void;
  onChangeColumns: (columns: GridColumns) => void;
  groupId: string;
}

const COLUMN_OPTIONS: GridColumns[] = [2, 3, 4];

export function getGridColsClass(columns: GridColumns): string {
  switch (columns) {
    case 2:
      return 'grid-cols-2 gap-3.5 sm:gap-4';
    case 3:
      return 'grid-cols-3 gap-2.5 sm:gap-4';
    case 4:
      return 'grid-cols-4 gap-2 sm:gap-3.5';
  }
}

export function ViewModeToggle({
  mode,
  columns,
  onChangeMode,
  onChangeColumns,
  groupId,
}: ViewModeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Cambiar vista y columnas"
      className="ui-glass-pill inline-flex shrink-0 items-center rounded-full p-1 md-theme-transition"
    >
      {COLUMN_OPTIONS.map((cols) => {
        const active = mode === 'grid' && columns === cols;
        return (
          <button
            key={cols}
            type="button"
            onClick={() => {
              onChangeColumns(cols);
              if (mode !== 'grid') onChangeMode('grid');
            }}
            aria-label={`Vista en cuadrícula de ${cols} por fila`}
            aria-pressed={active}
            className={cn(
              'relative flex h-9 min-w-[36px] items-center justify-center rounded-full px-2.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]',
              active
                ? 'text-[var(--md-on-primary-container)]'
                : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
            )}
          >
            {active && (
              <motion.span
                layoutId={`view-toggle-${groupId}`}
                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-full bg-[var(--md-primary-container)]"
              />
            )}
            <span className="relative z-10">x{cols}</span>
          </button>
        );
      })}

      <span
        aria-hidden="true"
        className="mx-0.5 h-5 w-px bg-[var(--md-outline-variant)]/55"
      />

      <button
        type="button"
        onClick={() => onChangeMode('list')}
        aria-label="Vista en lista"
        aria-pressed={mode === 'list'}
        className={cn(
          'relative flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]',
          mode === 'list'
            ? 'text-[var(--md-on-primary-container)]'
            : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
        )}
      >
        {mode === 'list' && (
          <motion.span
            layoutId={`view-toggle-${groupId}`}
            transition={{ type: 'spring', stiffness: 450, damping: 34 }}
            className="absolute inset-0 rounded-full bg-[var(--md-primary-container)]"
          />
        )}
        <List className="relative z-10 h-4 w-4" />
      </button>
    </div>
  );
}
