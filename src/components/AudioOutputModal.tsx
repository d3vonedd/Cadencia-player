import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowDown,
  Check,
  ChevronRight,
  Headphones,
  MonitorSpeaker,
  RefreshCw,
  Speaker,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Song } from '@/src/types/music';
import { synthEngine } from '@/src/audio/synthEngine';
import { cn } from '@/src/utils/format';

export interface OutputDeviceOption {
  deviceId: string;
  label: string;
  kind: 'headphones' | 'monitor' | 'speaker';
}

interface AudioOutputModalProps {
  open: boolean;
  song: Song;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  selectedDeviceId: string;
  onClose: () => void;
  onSelectDevice: (deviceId: string, label: string) => void;
  onVolumeChange: (val: number) => void;
  onSetMuteVolume: () => void;
  onSetMaxVolume: () => void;
}

function classifyDeviceKind(label: string): OutputDeviceOption['kind'] {
  const lower = label.toLowerCase();
  if (
    lower.includes('headphone') ||
    lower.includes('auricular') ||
    lower.includes('audífono') ||
    lower.includes('airpods') ||
    lower.includes('buds') ||
    lower.includes('headset') ||
    lower.includes('bluetooth') ||
    lower.includes('wireless') ||
    lower.includes('earphone')
  ) {
    return 'headphones';
  }
  if (
    lower.includes('hdmi') ||
    lower.includes('display') ||
    lower.includes('monitor') ||
    lower.includes('tv')
  ) {
    return 'monitor';
  }
  return 'speaker';
}

function DeviceIcon({
  kind,
  className,
}: {
  kind: OutputDeviceOption['kind'];
  className?: string;
}) {
  if (kind === 'headphones') return <Headphones className={className} />;
  if (kind === 'monitor') return <MonitorSpeaker className={className} />;
  return <Speaker className={className} />;
}

function OutputVolumeSlider({
  value,
  onChange,
  ariaLabel,
}: {
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const ratio = Math.max(0, Math.min(1, value));

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const nextRatio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onChange(nextRatio);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={1}
      aria-valuenow={Number(ratio.toFixed(2))}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          onChange(Math.min(1, value + 0.05));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          onChange(Math.max(0, value - 0.05));
        }
      }}
      className="group relative flex h-8 w-full cursor-pointer touch-none items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]"
    >
      <div
        className={cn(
          'relative h-3 w-full overflow-hidden rounded-full bg-black/[0.15] ring-1 ring-inset ring-black/[0.06] transition-transform duration-150 dark:bg-white/[0.20] dark:ring-white/[0.10]',
          dragging ? 'scale-y-[1.22]' : 'group-hover:scale-y-[1.12]'
        )}
      >
        <div
          className="h-full origin-left rounded-full bg-[var(--md-primary)] transition-[width] duration-75 ease-out"
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}

export function AudioOutputModal({
  open,
  song,
  isPlaying,
  volume,
  isMuted,
  selectedDeviceId,
  onClose,
  onSelectDevice,
  onVolumeChange,
  onSetMuteVolume,
  onSetMaxVolume,
}: AudioOutputModalProps) {
  const [devices, setDevices] = useState<OutputDeviceOption[]>([]);
  const [pipelineOpen, setPipelineOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const effectiveVolume = isMuted ? 0 : volume;
  const volumePercent = Math.round(effectiveVolume * 100);

  const canSwitchSink = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const hasMediaSink =
      typeof HTMLMediaElement !== 'undefined' &&
      'setSinkId' in HTMLMediaElement.prototype;
    const hasCtxSink =
      typeof AudioContext !== 'undefined' && 'setSinkId' in AudioContext.prototype;
    return hasMediaSink || hasCtxSink;
  }, []);

  const refreshDevices = useCallback(async () => {
    const fallbackDefault: OutputDeviceOption = {
      deviceId: 'default',
      label: 'Salida predeterminada del sistema',
      kind: 'speaker',
    };

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.enumerateDevices !== 'function'
    ) {
      setDevices([fallbackDefault]);
      return;
    }

    setIsRefreshing(true);
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const outputs = all.filter((d) => d.kind === 'audiooutput');
      if (outputs.length === 0) {
        setDevices([fallbackDefault]);
        return;
      }

      const mapped: OutputDeviceOption[] = [];
      const seen = new Set<string>();
      outputs.forEach((d, idx) => {
        const id = d.deviceId || (idx === 0 ? 'default' : `output-${idx}`);
        if (seen.has(id)) return;
        seen.add(id);
        const cleanLabel =
          d.label?.trim() ||
          (id === 'default'
            ? 'Salida predeterminada del sistema'
            : `Salida de audio ${idx + 1}`);
        mapped.push({
          deviceId: id,
          label: cleanLabel,
          kind: classifyDeviceKind(cleanLabel),
        });
      });

      if (!mapped.some((d) => d.deviceId === 'default')) {
        mapped.unshift(fallbackDefault);
      }
      setDevices(mapped);
    } catch {
      setDevices([fallbackDefault]);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    refreshDevices();

    const md = navigator?.mediaDevices;
    if (md && typeof md.addEventListener === 'function') {
      md.addEventListener('devicechange', refreshDevices);
      return () => md.removeEventListener('devicechange', refreshDevices);
    }
  }, [open, refreshDevices]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const activeDevice = useMemo(
    () =>
      devices.find((d) => d.deviceId === selectedDeviceId) ??
      devices[0] ?? {
        deviceId: 'default',
        label: 'Salida predeterminada del sistema',
        kind: 'speaker' as const,
      },
    [devices, selectedDeviceId]
  );

  const pipelineInfo = useMemo(() => synthEngine.getAudioPipelineInfo(), [open, isPlaying, song.id]);

  const pipelineStages = useMemo(() => {
    if (song.isLocal) {
      const meta = song.audioMeta;
      const sampleRateLabel = meta?.sampleRate
        ? `${(meta.sampleRate / 1000).toFixed(meta.sampleRate % 1000 === 0 ? 0 : 1)} kHz`
        : 'Nativo';
      const bitrateLabel = meta?.bitrateKbps ? `${meta.bitrateKbps} kbps` : null;
      return [
        {
          label: 'Fuente',
          value: meta?.format ? `Archivo ${meta.format}` : 'Archivo local',
          detail: [sampleRateLabel, bitrateLabel].filter(Boolean).join(' · '),
        },
        {
          label: 'Decodificación',
          value: 'HTMLAudioElement',
          detail: isPlaying ? 'Reproducción activa' : 'En pausa',
        },
        {
          label: 'Control de nivel',
          value: `Ganancia ${volumePercent}%`,
          detail: isMuted || volumePercent === 0 ? 'Silenciado' : 'Señal directa',
        },
        {
          label: 'Salida',
          value: activeDevice.label,
          detail: canSwitchSink ? 'Enrutamiento configurable' : 'Gestionado por el sistema',
        },
      ];
    }

    const stateLabel =
      pipelineInfo.state === 'running'
        ? 'En ejecución'
        : pipelineInfo.state === 'suspended'
          ? 'Suspendido'
          : 'En espera';

    return [
      {
        label: 'Fuente',
        value: 'Cadencia Synth Engine',
        detail: song.synth
          ? `${song.synth.bpm} BPM · ${song.synth.timbre}`
          : 'Síntesis Web Audio API',
      },
      {
        label: 'Procesamiento',
        value: 'GainNode → BiquadFilter',
        detail: `Pasa-bajos ${pipelineInfo.filterCutoffHz} Hz · Ganancia ${volumePercent}%`,
      },
      {
        label: 'Motor de audio',
        value: pipelineInfo.sampleRate
          ? `${(pipelineInfo.sampleRate / 1000).toFixed(1).replace(/\.0$/, '')} kHz`
          : 'Web Audio API',
        detail: pipelineInfo.outputLatencyMs
          ? `${stateLabel} · ${pipelineInfo.outputLatencyMs} ms`
          : stateLabel,
      },
      {
        label: 'Salida',
        value: activeDevice.label,
        detail: canSwitchSink ? 'Enrutamiento configurable' : 'Gestionado por el sistema',
      },
    ];
  }, [song, isPlaying, volumePercent, isMuted, activeDevice, canSwitchSink, pipelineInfo]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[85] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="audio-output-title"
            initial={{ y: '100%', opacity: 0.8 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full overflow-y-auto rounded-t-[32px] bg-[var(--md-surface-container-low)] p-6 shadow-2xl sm:max-w-md sm:rounded-[32px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
                  <DeviceIcon kind={activeDevice.kind} className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="audio-output-title"
                    className="font-display text-xl font-bold leading-tight text-[var(--md-on-surface)]"
                  >
                    Audio Output
                  </h2>
                  <p className="text-xs text-[var(--md-on-surface-variant)]">
                    {activeDevice.label}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar Audio Output"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Volume Bar Section */}
            <div className="mt-6 rounded-[24px] bg-[var(--md-surface-container)] p-4">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
                  Volumen
                </span>
                <span className="tabular-nums text-xs font-bold text-[var(--md-primary)]">
                  {volumePercent}%
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onSetMuteVolume}
                  aria-label="Volumen a cero"
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[var(--md-surface-container-highest)] active:scale-90',
                    effectiveVolume === 0
                      ? 'text-[var(--md-primary)]'
                      : 'text-[var(--md-on-surface-variant)]'
                  )}
                >
                  <VolumeX className="h-4 w-4" />
                </button>

                <OutputVolumeSlider
                  value={effectiveVolume}
                  onChange={onVolumeChange}
                  ariaLabel={`Volumen: ${volumePercent}%`}
                />

                <button
                  type="button"
                  onClick={onSetMaxVolume}
                  aria-label="Volumen máximo"
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[var(--md-surface-container-highest)] active:scale-90',
                    effectiveVolume >= 0.99
                      ? 'text-[var(--md-primary)]'
                      : 'text-[var(--md-on-surface-variant)]'
                  )}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Output Devices List */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
                  Dispositivo de salida
                </span>
                <button
                  type="button"
                  onClick={refreshDevices}
                  aria-label="Actualizar dispositivos de audio"
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-[var(--md-primary)] transition-colors hover:bg-[var(--md-primary-container)]/40"
                >
                  <RefreshCw className={cn('h-3 w-3', isRefreshing && 'animate-spin')} />
                  <span>Actualizar</span>
                </button>
              </div>

              <div className="space-y-1.5">
                {devices.map((device) => {
                  const selected = device.deviceId === activeDevice.deviceId;
                  return (
                    <button
                      key={device.deviceId}
                      type="button"
                      onClick={() => onSelectDevice(device.deviceId, device.label)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-[20px] px-3.5 py-3 text-left transition-colors',
                        selected
                          ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                          : 'bg-[var(--md-surface-container)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]'
                      )}
                    >
                      <DeviceIcon
                        kind={device.kind}
                        className={cn(
                          'h-5 w-5 shrink-0',
                          selected
                            ? 'text-[var(--md-on-primary-container)]'
                            : 'text-[var(--md-on-surface-variant)]'
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{device.label}</p>
                        <p
                          className={cn(
                            'text-[11px]',
                            selected
                              ? 'text-[var(--md-on-primary-container)]/75'
                              : 'text-[var(--md-on-surface-variant)]'
                          )}
                        >
                          {selected
                            ? 'Reproduciendo aquí'
                            : canSwitchSink
                              ? 'Tocar para cambiar salida'
                              : 'Controlado por el dispositivo'}
                        </p>
                      </div>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Audio Pipeline Expandable Option */}
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setPipelineOpen((prev) => !prev)}
                aria-expanded={pipelineOpen}
                className="flex w-full items-center justify-between gap-3 rounded-[22px] bg-[var(--md-surface-container)] px-4 py-3.5 text-left transition-colors hover:bg-[var(--md-surface-container-high)]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]">
                    <Activity className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--md-on-surface)]">
                      Audio Pipeline
                    </p>
                    <p className="text-[11px] text-[var(--md-on-surface-variant)]">
                      Ruta de señal de audio en tiempo real
                    </p>
                  </div>
                </div>
                <ChevronRight
                  className={cn(
                    'h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)] transition-transform duration-200',
                    pipelineOpen && 'rotate-90'
                  )}
                />
              </button>

              <AnimatePresence initial={false}>
                {pipelineOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2.5 space-y-1.5 rounded-[22px] bg-[var(--md-surface-container)]/75 p-3.5">
                      {pipelineStages.map((stage, idx) => (
                        <div key={stage.label}>
                          <div className="rounded-2xl bg-[var(--md-surface-container-low)] px-3.5 py-2.5">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--md-primary)]">
                              {stage.label}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-[var(--md-on-surface)]">
                              {stage.value}
                            </p>
                            <p className="mt-0.5 tabular-nums text-[11px] text-[var(--md-on-surface-variant)]">
                              {stage.detail}
                            </p>
                          </div>
                          {idx < pipelineStages.length - 1 && (
                            <div className="flex justify-center py-0.5 text-[var(--md-on-surface-variant)]/55">
                              <ArrowDown className="h-3.5 w-3.5" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
