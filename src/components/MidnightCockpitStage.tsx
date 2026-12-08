import { Car, Pause, Play, SkipBack, SkipForward, Upload, UserCheck, Volume2, VolumeX, X } from 'lucide-react';
import {
  AppLanguage,
  DuaaStatus,
  EngineEvaluation,
  EngineRules,
  Signals,
} from '../types/context';
import { DEFAULT_DUAA_RECITER } from '../utils/audioCue';

interface MidnightCockpitStageProps {
  lang: AppLanguage;
  signals: Signals;
  rules: EngineRules;
  evaluation: EngineEvaluation;
  duaaStatus: DuaaStatus;
  duaaProgress: { current: number; duration: number };
  soundEnabled: boolean;
  customAudioName: string | null;
  onToggleSound: () => void;
  onPlayDuaa: () => void;
  onStopDuaa: () => void;
  onPickAudio: () => void;
  onClearCustomAudio: () => void;
  onUpdateSignals: (patch: Partial<Signals>) => void;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MidnightCockpitStage({
  lang,
  signals,
  rules,
  evaluation,
  duaaStatus,
  duaaProgress,
  soundEnabled,
  customAudioName,
  onToggleSound,
  onPlayDuaa,
  onStopDuaa,
  onPickAudio,
  onClearCustomAudio,
  onUpdateSignals,
}: MidnightCockpitStageProps) {
  const isEn = lang === 'en';
  const isPlaying = duaaStatus === 'playing';
  const isMyCarActive =
    signals.bluetooth === 'my_car' || signals.bluetooth === 'family_car';
  const isPassenger = signals.userOverride === 'passenger';

  // Gauge arc geometry (260 degree sweep)
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const maxArc = circumference * (260 / 360);
  const speedRatio = Math.min(1, Math.max(0, signals.speedKmh / 120));
  const activeArc = maxArc * speedRatio;

  const durationSec = duaaProgress.duration > 0 ? duaaProgress.duration : 51;
  const currentSec = Math.min(durationSec, Math.max(0, duaaProgress.current));
  const waveProgress =
    duaaStatus === 'completed'
      ? 1
      : isPlaying && durationSec > 0
        ? Math.min(1, Math.max(0.03, currentSec / durationSec))
        : 0.03;

  const stateColorClass =
    evaluation.state === 'ACTIVE_DRIVING'
      ? 'text-emerald-300'
      : evaluation.state === 'CALL_DEFERRED'
        ? 'text-rose-400'
        : evaluation.state === 'STANDBY'
          ? 'text-amber-300'
          : evaluation.state === 'PASSENGER_PAUSED'
            ? 'text-slate-300'
            : 'text-slate-100';

  const statusHeadline =
    evaluation.state === 'IDLE'
      ? isEn
        ? 'Ready for Your Car'
        : 'جاهز لسيارتك'
      : evaluation.headline;

  // 52 fine-grained waveform bars matching the signature clustered cyan-to-gold spectrum
  const bars = Array.from({ length: 52 }, (_, idx) => {
    const t = idx / 51;
    const centerBurst =
      Math.exp(-Math.pow((t - 0.34) / 0.08, 2)) * 0.92 +
      Math.exp(-Math.pow((t - 0.5) / 0.07, 2)) * 0.65 +
      Math.exp(-Math.pow((t - 0.66) / 0.08, 2)) * 0.88;
    const ripple = 0.12 + 0.14 * Math.abs(Math.sin(t * Math.PI * 14));
    return Math.min(100, Math.round((centerBurst + ripple) * 78));
  });

  return (
    <section
      aria-label={isEn ? 'Midnight Cockpit View' : 'واجهة قمرة القيادة الليلية'}
      className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-b from-[#060D14] via-[#09141E] to-[#060B11] p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
    >
      {/* Ambient Dual Cyan & Amber Cockpit Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -left-12 w-64 h-64 rounded-full bg-cyan-400/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-4 -right-12 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl"
      />

      <div className="relative max-w-md mx-auto flex flex-col items-center gap-6">
        {/* Hero Circular Dual-Glow Speedometer Ring */}
        <div className="relative flex flex-col items-center">
          <div className="relative w-64 h-64 flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-3 rounded-full bg-gradient-to-r from-cyan-400/20 via-transparent to-amber-400/20 blur-2xl pointer-events-none"
            />

            <svg
              viewBox="0 0 220 220"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="cockpitRingMain" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="48%" stopColor="#5EEAD4" />
                  <stop offset="76%" stopColor="#FBBF24" />
                  <stop offset="100%" stopColor="#D97706" />
                </linearGradient>
                <filter id="cockpitNeonGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Soft outer ambient halo */}
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="url(#cockpitRingMain)"
                strokeWidth="15"
                strokeOpacity="0.28"
                strokeDasharray={`${maxArc} ${circumference}`}
                transform="rotate(140 110 110)"
                strokeLinecap="round"
                filter="url(#cockpitNeonGlow)"
              />

              {/* Outer thin concentric rim */}
              <circle
                cx="110"
                cy="110"
                r="101"
                fill="none"
                stroke="url(#cockpitRingMain)"
                strokeWidth="2.5"
                strokeOpacity="0.45"
                strokeDasharray={`${circumference * (252 / 360)} ${circumference}`}
                transform="rotate(144 110 110)"
                strokeLinecap="round"
              />

              {/* Primary Bright Cyan-to-Gold Cockpit Ring */}
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="url(#cockpitRingMain)"
                strokeWidth="9.5"
                strokeOpacity="0.92"
                strokeDasharray={`${maxArc} ${circumference}`}
                transform="rotate(140 110 110)"
                strokeLinecap="round"
                filter="url(#cockpitNeonGlow)"
              />

              {/* Inner subtle ring track */}
              <circle
                cx="110"
                cy="110"
                r="76"
                fill="none"
                stroke="url(#cockpitRingMain)"
                strokeWidth="1.5"
                strokeOpacity="0.22"
                strokeDasharray={`${circumference * (240 / 360)} ${circumference}`}
                transform="rotate(150 110 110)"
                strokeLinecap="round"
              />

              {/* Active Speed Boost Highlight when moving */}
              {signals.speedKmh > 0 && (
                <circle
                  cx="110"
                  cy="110"
                  r={radius}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                  strokeOpacity="0.7"
                  strokeDasharray={`${activeArc} ${circumference}`}
                  transform="rotate(140 110 110)"
                  strokeLinecap="round"
                  className="transition-all duration-300"
                />
              )}
            </svg>

            {/* Center Numeric Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pt-5 text-center px-6">
              <span className="font-mono-tabular text-6xl font-bold tracking-tight text-white leading-none drop-shadow">
                {signals.speedKmh}
              </span>
              <span className="mt-1.5 text-sm font-medium text-slate-300">
                {isEn ? 'km/h' : 'كم/س'}
              </span>
              <span
                className={`mt-4 text-sm font-semibold leading-tight max-w-[175px] truncate ${stateColorClass}`}
              >
                {statusHeadline}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-400 text-center max-w-sm leading-relaxed">
            {evaluation.reason}
          </p>
        </div>

        {/* Duaa AlSafar Glowing Waveform Audio Player Card */}
        <div
          className={`w-full rounded-2xl border bg-[#111923]/95 p-5 space-y-4 shadow-[0_14px_34px_rgba(0,0,0,0.45)] transition-colors ${
            isPlaying ? 'border-cyan-400/60' : 'border-slate-700/70'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0 text-center flex-1">
              <h2 className="text-base font-bold text-white truncate">
                {isEn ? 'Duaa AlSafar — Safety' : 'دعاء السفر — الأمان'}
              </h2>
              <p className="text-xs text-slate-300 truncate">
                {customAudioName ||
                  (isEn
                    ? 'Sheikh Mishary Rashid Alafasy'
                    : DEFAULT_DUAA_RECITER)}
              </p>
            </div>
          </div>

          {/* Clustered Cyan-to-Gold Spectrum Waveform */}
          <div dir="ltr" className="space-y-2">
            <div className="relative h-9 flex items-center justify-between gap-[2px]">
              {/* Center subtle track line */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] bg-slate-600/50"
              />
              {/* Playhead glowing white dot */}
              <span
                aria-hidden="true"
                style={{ left: `${Math.min(97, Math.max(1, waveProgress * 100))}%` }}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.95)] z-10 transition-all duration-200"
              />

              {bars.map((pct, idx) => {
                const pos = idx / (bars.length - 1);
                const barColor =
                  pos < 0.46
                    ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.55)]'
                    : pos < 0.56
                      ? 'bg-emerald-300 shadow-[0_0_8px_rgba(94,234,212,0.45)]'
                      : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.55)]';
                const dimmed =
                  !isPlaying && idx > 8 && idx < 43
                    ? 'opacity-85'
                    : isPlaying
                      ? 'opacity-100 animate-pulse'
                      : 'opacity-40';
                return (
                  <span
                    key={idx}
                    style={{
                      height: `${Math.max(10, isPlaying ? pct * (0.78 + (idx % 3) * 0.11) : pct)}%`,
                    }}
                    className={`relative z-0 flex-1 rounded-full transition-all duration-200 ${barColor} ${dimmed}`}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-300">
              <span>{formatClock(currentSec)}</span>
              <span>{formatClock(durationSec)}</span>
            </div>
          </div>

          {/* Center Controls: Back/Custom · Glowing Play/Pause Ring · Sound/Mute */}
          <div className="flex items-center justify-center gap-6 pt-1">
            {customAudioName ? (
              <button
                type="button"
                onClick={onClearCustomAudio}
                title={customAudioName}
                className="p-2 text-cyan-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onPickAudio}
                title={isEn ? 'Choose Custom Audio' : 'اختيار صوت آخر'}
                className="p-2 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>
            )}

            <button
              type="button"
              onClick={isPlaying ? onStopDuaa : onPlayDuaa}
              aria-label={
                isPlaying
                  ? isEn
                    ? 'Stop Duaa'
                    : 'إيقاف الدعاء'
                  : isEn
                    ? 'Play Duaa'
                    : 'تشغيل الدعاء'
              }
              className="w-14 h-14 rounded-full p-[2.5px] bg-gradient-to-r from-cyan-400 via-teal-300 to-amber-400 shadow-[0_0_22px_rgba(34,211,238,0.35)] hover:scale-105 transition-transform cursor-pointer shrink-0"
            >
              <span className="w-full h-full rounded-full bg-[#16202B] flex items-center justify-center text-white">
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ms-0.5" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title={
                soundEnabled
                  ? isEn
                    ? 'Mute Auto Duaa'
                    : 'كتم الصوت التلقائي'
                  : isEn
                    ? 'Enable Auto Duaa'
                    : 'تفعيل الصوت التلقائي'
              }
              className={`p-2 transition-colors cursor-pointer ${
                soundEnabled ? 'text-slate-300 hover:text-cyan-300' : 'text-amber-400'
              }`}
            >
              {soundEnabled ? (
                <SkipForward className="w-4 h-4 fill-current" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-2.5">
            <button
              type="button"
              onClick={onPickAudio}
              className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              <span>{isEn ? 'Custom Audio' : 'استبدال الصوت'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-3 h-3 text-cyan-400" />
              ) : (
                <VolumeX className="w-3 h-3 text-amber-400" />
              )}
              <span>
                {soundEnabled
                  ? isEn
                    ? `Auto Audio · ${evaluation.effectiveVolumePercent}%`
                    : `تشغيل تلقائي · ${evaluation.effectiveVolumePercent}%`
                  : isEn
                    ? 'Audio Muted'
                    : 'الصوت صامت'}
              </span>
            </button>
          </div>
        </div>

        {/* 2-Column Glowing Quick Action Tiles */}
        <div className="w-full grid grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => {
              if (isMyCarActive) {
                onUpdateSignals({
                  bluetooth: 'disconnected',
                  speedKmh: 0,
                  userOverride: 'none',
                });
              } else {
                onUpdateSignals({
                  bluetooth: 'my_car',
                  speedKmh: Math.max(rules.speedThresholdKmh + 15, 30),
                  onCall: false,
                  userOverride: 'none',
                });
              }
            }}
            className={`h-28 rounded-2xl border p-4 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
              isMyCarActive
                ? 'border-cyan-400 bg-[#0D212C] shadow-[0_0_24px_rgba(34,211,238,0.28)]'
                : 'border-cyan-400/70 bg-[#0C1822] shadow-[0_0_18px_rgba(34,211,238,0.16)] hover:border-cyan-300'
            }`}
          >
            <Car className="w-6 h-6 text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]" />
            <span className="text-sm font-semibold text-white">
              {isMyCarActive
                ? isEn
                  ? 'Monitor Active'
                  : 'المراقب نشط'
                : isEn
                  ? 'Start Monitor'
                  : 'تشغيل المراقب'}
            </span>
            <span className="text-[11px] text-cyan-300">
              {isMyCarActive
                ? isEn
                  ? 'Driving · Tap to Exit'
                  : 'نشط · اضغط للإنهاء'
                : isEn
                  ? 'Tap to Test Car'
                  : 'جاهز · اضغط للتجربة'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateSignals({
                userOverride: isPassenger ? 'none' : 'passenger',
              })
            }
            className={`h-28 rounded-2xl border p-4 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
              isPassenger
                ? 'border-amber-400 bg-[#1F1A0F] shadow-[0_0_22px_rgba(251,191,36,0.22)]'
                : 'border-slate-700/80 bg-[#0F151E] hover:border-slate-600'
            }`}
          >
            <UserCheck
              className={`w-6 h-6 ${
                isPassenger ? 'text-amber-400' : 'text-slate-300'
              }`}
            />
            <span className="text-sm font-semibold text-white">
              {isEn ? 'Passenger Mode' : 'وضع الراكب'}
            </span>
            <span
              className={`text-[11px] ${
                isPassenger ? 'text-amber-300' : 'text-slate-400'
              }`}
            >
              {isPassenger
                ? isEn
                  ? 'Active (Paused)'
                  : 'مُفعّل (متوقف)'
                : isEn
                  ? "I'm Not Driving"
                  : 'أنا راكب الآن'}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
