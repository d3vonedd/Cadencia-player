import { motion } from 'framer-motion';
import { cn } from '@/src/utils/format';

interface PlayingBarsProps {
  isPlaying: boolean;
  colorClass?: string;
  className?: string;
}

export function PlayingBars({
  isPlaying,
  colorClass = 'bg-[var(--md-primary)]',
  className,
}: PlayingBarsProps) {
  const bars = [
    { delay: 0, values: [0.35, 1, 0.45, 0.85, 0.35] },
    { delay: 0.14, values: [0.85, 0.3, 1, 0.5, 0.85] },
    { delay: 0.28, values: [0.5, 0.9, 0.3, 0.95, 0.5] },
  ];

  return (
    <div
      className={cn('flex h-3.5 items-end justify-center gap-[2px]', className)}
      aria-hidden="true"
    >
      {bars.map((bar, idx) => (
        <motion.span
          key={idx}
          className={cn('w-[3px] origin-bottom rounded-full h-full', colorClass)}
          animate={
            isPlaying
              ? { scaleY: bar.values }
              : { scaleY: 0.28 }
          }
          transition={
            isPlaying
              ? {
                  duration: 0.95,
                  repeat: Infinity,
                  repeatType: 'loop',
                  ease: 'easeInOut',
                  delay: bar.delay,
                }
              : { duration: 0.2 }
          }
        />
      ))}
    </div>
  );
}
