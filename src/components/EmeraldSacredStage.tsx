import { useState } from 'react';
import {
  Bluetooth,
  Car,
  ChevronDown,
  ChevronUp,
  Gauge,
  Heart,
  PhoneOff,
  Repeat,
  RotateCcw,
  Share2,
  ShieldCheck,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  Moon,
  Upload,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ActiveAudioTrack,
  AppLanguage,
  DuaaStatus,
  EngineEvaluation,
  EngineRules,
  Signals,
} from '../types/context';
import {
  DEFAULT_DUAA_RECITER,
  DUAA_RETURN_APPEND_TEXT,
  DUAA_SAFAR_TEXT,
} from '../utils/audioCue';

interface EmeraldSacredStageProps {
  lang: AppLanguage;
  signals: Signals;
  rules: EngineRules;
  evaluation: EngineEvaluation;
  duaaStatus: DuaaStatus;
  activeAudioTrack: ActiveAudioTrack;
  duaaProgress: { current: number; duration: number };
  soundEnabled: boolean;
  customAudioName: string | null;
  totalDuaaPlaysCount: number;
  tasbeehCount: number;
  shareNotice: string | null;
  gpsEnabled: boolean;
  onToggleSound: () => void;
  onPlayDuaa: () => void;
  onPlayTrack: (track: Exclude<ActiveAudioTrack, 'custom'>) => void;
  onStopDuaa: () => void;
  onPickAudio: () => void;
  onClearCustomAudio: () => void;
  onUpdateSignals: (patch: Partial<Signals>) => void;
  onIncrementTasbeeh: () => void;
  onResetTasbeeh: () => void;
  onShareApp: () => void;
  onToggleGps: () => void;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function EmeraldSacredStage({
  lang,
  signals,
  rules,
  evaluation,
  duaaStatus,
  activeAudioTrack,
  duaaProgress,
  soundEnabled,
  customAudioName,
  totalDuaaPlaysCount,
  tasbeehCount,
  shareNotice,
  gpsEnabled,
  onToggleSound,
  onPlayDuaa,
  onPlayTrack,
  onStopDuaa,
  onPickAudio,
  onClearCustomAudio,
  onUpdateSignals,
  onIncrementTasbeeh,
  onResetTasbeeh,
  onShareApp,
  onToggleGps,
}: EmeraldSacredStageProps) {
  const isEn = lang === 'en';
  const [showFullDuaa, setShowFullDuaa] = useState(false);

  const isPlaying = duaaStatus === 'playing';
  const isMyCarActive =
    signals.bluetooth === 'my_car' || signals.bluetooth === 'family_car';
  const isPassenger = signals.userOverride === 'passenger';

  const durationSec = duaaProgress.duration > 0 ? duaaProgress.duration : 93;
  const currentSec = isPlaying
    ? Math.min(durationSec, Math.max(0, duaaProgress.current))
    : 0;
  const waveProgress =
    isPlaying && durationSec > 0
      ? Math.min(1, Math.max(0.03, currentSec / durationSec))
      : 0.35;

  const trackHeadline =
    activeAudioTrack === 'adkar_sabah'
      ? isEn
        ? 'Morning Adhkar (Mishary Alafasy)'
        : 'أَذْكَارُ الصَّبَاحِ المُبَارَكَةِ'
      : activeAudioTrack === 'adkar_masaa'
        ? isEn
          ? 'Evening Adhkar (Mishary Alafasy)'
          : 'أَذْكَارُ المَسَاءِ المُبَارَكَةِ'
        : activeAudioTrack === 'duaa_riding'
          ? isEn
            ? 'Short Riding Duaa'
            : 'دُعَاءُ الرُّكُوبِ المُخْتَصَرُ'
          : activeAudioTrack === 'duaa_return'
            ? isEn
              ? 'Return-from-Travel Dhikr'
              : 'ذِكْرُ الرُّجُوعِ مِنَ السَّفَرِ'
            : isEn
              ? 'Travel Duaa in Car'
              : 'دُعَاءُ السَّفَرِ فِي السَّيَّارَةِ';

  // 54 fine SVG waveform bars modeled after the Emerald & Gold design
  const bars = Array.from({ length: 54 }, (_, idx) => {
    const t = idx / 53;
    const envelope =
      0.24 +
      0.76 *
        Math.abs(Math.sin(t * Math.PI * 5.2 + 0.4)) *
        (0.65 + 0.35 * Math.sin(t * Math.PI));
    return Math.min(1, Math.max(0.14, envelope));
  });

  const bluetoothStatusLabel =
    signals.bluetooth === 'my_car'
      ? isEn
        ? 'My Car — Connected'
        : 'سيارتي — متصل الآن'
      : signals.bluetooth === 'family_car'
        ? isEn
          ? 'Family Car — Connected'
          : 'سيارة العائلة — متصل'
        : signals.bluetooth === 'other_car'
          ? isEn
            ? 'Other Car (Ignored)'
            : 'سيارة أخرى (متجاهلة)'
          : isEn
            ? 'Waiting for Car'
            : 'بانتظار بلوتوث سيارتك';

  return (
    <section
      aria-label={
        isEn ? 'Emerald Sacred Travel Duaa' : 'الواجهة الروحانية لدعاء السفر'
      }
      className="relative overflow-hidden rounded-2xl border border-[#C9A961]/40 bg-[#061A14] px-3.5 py-5 sm:p-6 shadow-2xl"
    >
      <div className="relative max-w-md mx-auto flex flex-col items-center gap-4">
        {/* Sleek Top Live Speedometer Strip (Emerald & Gold) */}
        <button
          type="button"
          onClick={onToggleGps}
          className="w-full rounded-xl border border-[#C9A961]/55 bg-[#09241D] px-4 py-2.5 flex items-center justify-between gap-3 hover:border-[#FCE9A6] transition-colors cursor-pointer shadow-lg"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#C9A961]/15 border border-[#C9A961]/45 flex items-center justify-center shrink-0">
              <Gauge className="w-4 h-4 text-[#FCE9A6]" />
            </div>
            <div className="text-start min-w-0">
              <div className="text-xs font-semibold text-[#FCE9A6] flex items-center gap-1.5">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    gpsEnabled || signals.speedKmh > 0
                      ? 'bg-emerald-400'
                      : 'bg-[#DFBE6F]/70'
                  }`}
                />
                <span>{isEn ? 'Live Speed' : 'السرعة الحالية'}</span>
              </div>
              <div className="text-[10px] text-[#BFE3D5] truncate">
                {gpsEnabled
                  ? isEn
                    ? 'Live GPS active (tap to pause)'
                    : 'GPS الحي نشط (اضغط للإيقاف)'
                  : isEn
                    ? 'Tap to read live GPS speed'
                    : 'اضغط لقراءة سرعة GPS الحقيقية'}
              </div>
            </div>
          </div>

          <div
            dir="ltr"
            className="flex items-baseline gap-1 px-3 py-1 rounded-lg bg-[#061A14] border border-[#C9A961]/45 shrink-0"
          >
            <span className="font-mono-tabular text-xl font-bold text-[#FCE9A6] leading-none">
              {Math.round(signals.speedKmh)}
            </span>
            <span className="text-[10px] font-semibold text-[#BFE3D5]">
              {isEn ? 'km/h' : 'كم/س'}
            </span>
          </div>
        </button>

        {/* Ornate Islamic Gold-Framed Travel Duaa Card (fill="none" SVG lines prevent Samsung Force Dark gray fill inversion) */}
        <div className="relative w-full rounded-2xl bg-[#09241D] px-4 py-6 sm:px-7 sm:py-7 shadow-xl">
          {/* Authentic Geometric Lattice & Pointed Arch Gold SVG Frame */}
          <svg
            viewBox="0 0 400 460"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <defs>
              <pattern
                id="islamicLatticePattern"
                width="18"
                height="18"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M9 0L18 9L9 18L0 9Z"
                  fill="none"
                  stroke="#C9A961"
                  strokeWidth="0.75"
                  strokeOpacity="0.55"
                />
                <circle cx="9" cy="9" r="1.3" fill="#E6CA82" fillOpacity="0.55" />
              </pattern>
            </defs>

            {/* Outer Rounded Gold Border */}
            <rect
              x="4"
              y="4"
              width="392"
              height="452"
              rx="18"
              fill="none"
              stroke="#C9A961"
              strokeOpacity="0.75"
              strokeWidth="1.5"
            />

            {/* Delicate Arabesque Lattice Border Strip */}
            <rect
              x="10"
              y="10"
              width="380"
              height="440"
              rx="14"
              fill="none"
              stroke="url(#islamicLatticePattern)"
              strokeWidth="9"
            />

            {/* Inner Pointed Islamic Arch Frame (MUST stay fill="none" so text contrast stays high on deep emerald!) */}
            <path
              d="M22 44 L200 18 L378 44 L378 426 L200 444 L22 426 Z"
              fill="none"
              stroke="#E6CA82"
              strokeOpacity="0.78"
              strokeWidth="1.4"
            />
            <path
              d="M27 48 L200 24 L373 48 L373 421 L200 438 L27 421 Z"
              fill="none"
              stroke="#C9A961"
              strokeOpacity="0.4"
              strokeWidth="0.9"
            />
          </svg>

          {/* Card Content Inside Ornate Frame */}
          <div className="relative z-10 px-3 pt-2 pb-1 space-y-4">
            {/* Titles */}
            <div className="text-center space-y-1">
              <div className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#E6CA82]">
                {isEn ? 'TRAVEL DUAA & ADHKAR' : 'الحِصْنُ وَالأَمَانُ فِي السَّفَر'}
              </div>
              <h2
                dir="rtl"
                className="text-2xl sm:text-[26px] font-bold text-[#FCE9A6] leading-snug"
              >
                {trackHeadline}
              </h2>
              <p className="text-xs font-medium text-[#BFE3D5]">
                {customAudioName ||
                  (isEn
                    ? 'Sheikh Mishary Rashid Alafasy'
                    : DEFAULT_DUAA_RECITER)}
              </p>
            </div>

            {/* Pure SVG Golden Audio Waveform + Progress Track (SVG gradients never invert on mobile browsers) */}
            <div dir="ltr" className="space-y-1.5 pt-1">
              <svg
                viewBox="0 0 324 68"
                className="w-full h-16 overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="goldWaveGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FCE9A6" />
                    <stop offset="50%" stopColor="#DFBE6F" />
                    <stop offset="100%" stopColor="#B8913D" />
                  </linearGradient>
                  <linearGradient id="goldTrackGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#C9A24D" />
                    <stop offset="100%" stopColor="#FCE9A6" />
                  </linearGradient>
                </defs>

                {bars.map((amp, idx) => {
                  const pos = idx / (bars.length - 1);
                  const isLit = pos <= waveProgress || isPlaying;
                  const h = 40 * amp;
                  const x = idx * 6 + 1.5;
                  const y = 24 - h / 2;
                  return (
                    <rect
                      key={idx}
                      x={x}
                      y={y}
                      width="2.6"
                      height={h}
                      rx="1.3"
                      fill={isLit ? 'url(#goldWaveGrad)' : '#4E7A6A'}
                      fillOpacity={isLit ? 1 : 0.8}
                    />
                  );
                })}

                {/* Progress Track Line */}
                <rect
                  x="0"
                  y="56"
                  width="324"
                  height="3.5"
                  rx="1.75"
                  fill="#2C5849"
                />
                <rect
                  x="0"
                  y="56"
                  width={Math.max(10, Math.round(324 * waveProgress))}
                  height="3.5"
                  rx="1.75"
                  fill="url(#goldTrackGrad)"
                />
                {/* Playhead Orb */}
                <circle
                  cx={Math.min(319, Math.max(5, Math.round(324 * waveProgress)))}
                  cy="57.75"
                  r="5.5"
                  fill="#FCE9A6"
                />
              </svg>

              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#FCE9A6]">
                <span>{formatClock(currentSec)}</span>
                <span>{formatClock(durationSec)}</span>
              </div>
            </div>

            {/* Classic 5-Control Golden Player Bar with SVG Metallic Gold Play/Pause Circle */}
            <div dir="ltr" className="flex items-center justify-center gap-4 pt-0.5">
              <button
                type="button"
                onClick={onPickAudio}
                title={isEn ? 'Choose Custom Audio' : 'اختيار صوت آخر'}
                className="p-1.5 text-[#BFE3D5] hover:text-[#FCE9A6] transition-colors cursor-pointer"
              >
                {customAudioName ? (
                  <X
                    onClick={(e) => {
                      e.stopPropagation();
                      onClearCustomAudio();
                    }}
                    className="w-4 h-4 text-[#FCE9A6]"
                  />
                ) : (
                  <Shuffle className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onPickAudio}
                title={isEn ? 'Upload Custom Audio' : 'تغيير الملف الصوتي'}
                className="p-1.5 text-[#E6CA82] hover:text-[#FCE9A6] transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>

              {/* Pure SVG Metallic Gold Play / Pause Circle (never inverted by browser Dark Mode) */}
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
                className="w-13 h-13 rounded-full hover:scale-105 transition-transform flex items-center justify-center cursor-pointer shrink-0"
              >
                <svg viewBox="0 0 56 56" className="w-full h-full">
                  <defs>
                    <linearGradient id="goldPlayCircle" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FCE9A6" />
                      <stop offset="55%" stopColor="#DFBE6F" />
                      <stop offset="100%" stopColor="#B8913D" />
                    </linearGradient>
                  </defs>
                  <circle cx="28" cy="28" r="27" fill="url(#goldPlayCircle)" />
                  {isPlaying ? (
                    <g fill="#071D17">
                      <rect x="20" y="18" width="5.5" height="20" rx="1.8" />
                      <rect x="30.5" y="18" width="5.5" height="20" rx="1.8" />
                    </g>
                  ) : (
                    <polygon points="23,17 40,28 23,39" fill="#071D17" />
                  )}
                </svg>
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                title={
                  soundEnabled
                    ? isEn
                      ? 'Auto Duaa Enabled'
                      : 'التشغيل التلقائي مُفعل'
                    : isEn
                      ? 'Audio Muted'
                      : 'الصوت صامت'
                }
                className="p-1.5 text-[#E6CA82] hover:text-[#FCE9A6] transition-colors cursor-pointer"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                title={isEn ? 'Toggle Sound' : 'تبديل الصوت'}
                className={`p-1.5 transition-colors cursor-pointer ${
                  soundEnabled ? 'text-[#BFE3D5] hover:text-[#FCE9A6]' : 'text-amber-300'
                }`}
              >
                {soundEnabled ? (
                  <Repeat className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Compact Sacred Ayah + Optional Full Duaa Expand */}
            <div className="border-t border-[#C9A961]/30 pt-3 text-center space-y-2">
              <div className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[#E6CA82]">
                {isEn ? 'DUAA: PROTECTION & SAFETY' : 'ذِكْرُ الرُّكُوبِ وَالسَّفَرِ'}
              </div>

              <p
                dir="rtl"
                className="text-base sm:text-lg font-semibold leading-relaxed text-[#FFF4D4]"
              >
                {showFullDuaa
                  ? `«${DUAA_SAFAR_TEXT}${
                      signals.isReturnTrip && rules.enableReturnDuaa
                        ? ` ${DUAA_RETURN_APPEND_TEXT}`
                        : ''
                    }»`
                  : '«سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ...»'}
              </p>

              <div className="flex items-center justify-center gap-3 pt-0.5 text-xs text-[#BFE3D5]">
                <button
                  type="button"
                  onClick={() => setShowFullDuaa((v) => !v)}
                  className="inline-flex items-center gap-1 font-medium text-[#FCE9A6] hover:underline cursor-pointer"
                >
                  {showFullDuaa ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Collapse' : 'اختصار النص'}</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Full Duaa' : 'قراءة الدعاء كاملاً'}</span>
                    </>
                  )}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onPickAudio}
                  className="inline-flex items-center gap-1 hover:text-[#FCE9A6] cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  <span>{isEn ? 'Custom Audio' : 'تغيير الصوت'}</span>
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="inline-flex items-center gap-1 hover:text-[#FCE9A6] cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3 h-3 text-[#FCE9A6]" />
                  ) : (
                    <VolumeX className="w-3 h-3 text-amber-300" />
                  )}
                  <span>{evaluation.effectiveVolumePercent}%</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Side-by-Side Emerald & Gold Status Cards */}
        <div className="w-full grid grid-cols-2 gap-3">
          {/* Card 1: Bluetooth Connection + Gold Bottom Status Bar */}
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
            className="rounded-xl border border-[#C9A961]/45 bg-[#09241D] overflow-hidden flex flex-col justify-between text-start hover:border-[#FCE9A6] transition-colors cursor-pointer"
          >
            <div className="p-3 sm:p-3.5 w-full flex items-start justify-between gap-1.5">
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] sm:text-xs font-semibold text-[#FCE9A6] leading-tight">
                  {isEn ? 'Bluetooth Connection' : 'بلوتوث السيارة'}
                </div>
                <div className="text-xs font-medium text-emerald-50 truncate">
                  {bluetoothStatusLabel}
                </div>
                <div className="text-[10px] text-[#BFE3D5] truncate">
                  {rules.triggerOnBluetoothImmediately
                    ? isEn
                      ? 'Instant trigger on connect'
                      : 'تشغيل فوري بالبلوتوث'
                    : isEn
                      ? `Triggers at ${rules.speedThresholdKmh}+ km/h`
                      : `التفعيل عند ${rules.speedThresholdKmh} كم/س`}
                </div>
              </div>
              <Bluetooth className="w-4 h-4 text-[#E6CA82] shrink-0 mt-0.5" />
            </div>

            <div className="w-full px-3 py-1.5 bg-[#DFBE6F] text-[#071D17] text-[10px] sm:text-[11px] font-bold flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 truncate">
                <Car className="w-3 h-3 shrink-0" />
                {isMyCarActive
                  ? isEn
                    ? 'CAR ACTIVE'
                    : 'داخل سيارتك'
                  : isEn
                    ? 'TEST CAR'
                    : 'تجربة السيارة'}
              </span>
              <span>{isMyCarActive ? '✓' : '→'}</span>
            </div>
          </button>

          {/* Card 2: Call Protection + Gold Bottom Status Bar */}
          <button
            type="button"
            onClick={() =>
              onUpdateSignals({
                userOverride: isPassenger ? 'none' : 'passenger',
              })
            }
            className="rounded-xl border border-[#C9A961]/45 bg-[#09241D] overflow-hidden flex flex-col justify-between text-start hover:border-[#FCE9A6] transition-colors cursor-pointer"
          >
            <div className="p-3 sm:p-3.5 w-full flex items-start justify-between gap-1.5">
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] sm:text-xs font-semibold text-[#FCE9A6] leading-tight">
                  {isEn ? 'Call Protection' : 'حماية المكالمات'}
                </div>
                <div className="text-xs font-medium text-emerald-50 truncate">
                  {signals.onCall
                    ? isEn
                      ? 'Call Blocked'
                      : 'مكالمة — محجوب'
                    : isPassenger
                      ? isEn
                        ? 'Passenger On'
                        : 'وضع الراكب'
                      : isEn
                        ? 'ACTIVE'
                        : 'نشط · آمن'}
                </div>
                <div className="text-[10px] text-[#BFE3D5] truncate">
                  {evaluation.headline}
                </div>
              </div>
              {signals.onCall ? (
                <PhoneOff className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              ) : isPassenger ? (
                <UserCheck className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-[#E6CA82] shrink-0 mt-0.5" />
              )}
            </div>

            <div className="w-full px-3 py-1.5 bg-[#DFBE6F] text-[#071D17] text-[10px] sm:text-[11px] font-bold flex items-center justify-between gap-1">
              <span className="truncate">
                {isPassenger
                  ? isEn
                    ? 'PAUSED (TAP)'
                    : 'راكب (إلغاء)'
                  : isEn
                    ? 'GOLD STATUS'
                    : 'حماية ذهبية'}
              </span>
              <span>{isPassenger ? '⏸' : '🛡'}</span>
            </div>
          </button>
        </div>

        {/* Quick Audio Strip: Sabah / Masaa / Short Riding Duaa */}
        <div className="w-full grid grid-cols-3 gap-2">
          {(
            [
              {
                track: 'adkar_sabah',
                labelAr: 'أذكار الصباح',
                labelEn: 'Morning',
                icon: <Sun className="w-3.5 h-3.5 shrink-0" />,
              },
              {
                track: 'adkar_masaa',
                labelAr: 'أذكار المساء',
                labelEn: 'Evening',
                icon: <Moon className="w-3.5 h-3.5 shrink-0" />,
              },
              {
                track: 'duaa_riding',
                labelAr: 'دعاء الركوب',
                labelEn: 'Riding Duaa',
                icon: <Car className="w-3.5 h-3.5 shrink-0" />,
              },
            ] as const
          ).map((item) => {
            const active = isPlaying && activeAudioTrack === item.track;
            return (
              <button
                key={item.track}
                type="button"
                onClick={() => (active ? onStopDuaa() : onPlayTrack(item.track))}
                className={`rounded-xl border px-2.5 py-2.5 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#DFBE6F] border-[#FCE9A6] text-[#071D17]'
                    : 'bg-[#09241D] border-[#C9A961]/40 text-[#FCE9A6] hover:border-[#FCE9A6]'
                }`}
              >
                {item.icon}
                <span className="truncate">
                  {isEn ? item.labelEn : item.labelAr}
                </span>
              </button>
            );
          })}
        </div>

        {/* Compact Electronic Tasbeeh Card */}
        <div className="w-full rounded-xl border border-[#C9A961]/45 bg-[#09241D] px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onIncrementTasbeeh}
            className="flex items-center gap-3 flex-1 min-w-0 text-start cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-full bg-[#DFBE6F] text-[#071D17] flex items-center justify-center font-mono-tabular text-sm font-extrabold shrink-0 group-active:scale-95 transition-transform">
              {tasbeehCount}
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs font-semibold text-[#FCE9A6] flex items-center gap-1.5 truncate">
                <Sparkles className="w-3.5 h-3.5 text-[#E6CA82] shrink-0" />
                <span>
                  {isEn
                    ? 'Electronic Tasbeeh (Tap)'
                    : 'السبحة الإلكترونية (اضغط للتسبيح)'}
                </span>
              </div>
              <div className="text-[11px] text-[#BFE3D5] truncate">
                {isEn
                  ? 'SubhanAllah · Alhamdulillah · Allahu Akbar'
                  : 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ · سُبْحَانَ اللَّهِ الْعَظِيمِ'}
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={onResetTasbeeh}
            title={isEn ? 'Reset Tasbeeh' : 'تصفير العداد'}
            className="p-2 rounded-lg text-[#BFE3D5] hover:text-[#FCE9A6] hover:bg-[#0F352B] transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Sadaqah Jariyah Banner + Dhikr Trip Counter + Share Action */}
        <div className="w-full rounded-xl border border-[#C9A961]/45 bg-[#09241D] px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#C9A961]/20 border border-[#C9A961]/50 flex items-center justify-center shrink-0">
                <Heart className="w-4 h-4 text-[#FCE9A6]" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-[#FCE9A6] truncate">
                  {isEn
                    ? 'Sadaqah Jariyah — Gaber Mohamed Mehany'
                    : 'صدقة جارية على روح والدي: جابر محمد مهني'}
                </div>
                <div className="text-[11px] text-[#BFE3D5] truncate">
                  {isEn
                    ? 'Please kindly pray for his mercy and forgiveness'
                    : 'فضلاً وليس أمراً الدعاء له بالرحمة والمغفرة'}
                </div>
              </div>
            </div>
            <div className="shrink-0 text-center px-2.5 py-1 rounded-lg bg-[#061A14] border border-[#C9A961]/40">
              <div className="text-xs font-mono-tabular font-bold text-[#FCE9A6]">
                {totalDuaaPlaysCount}
              </div>
              <div className="text-[9px] text-[#BFE3D5]">
                {isEn ? 'Trips' : 'رحلة'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#C9A961]/20">
            <span className="text-[11px] text-[#BFE3D5] truncate">
              {shareNotice ||
                (isEn
                  ? 'Share app so the ongoing reward multiplies'
                  : 'انشر التطبيق ليصل الدعاء وتدوم الصدقة الجارية')}
            </span>
            <button
              type="button"
              onClick={onShareApp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DFBE6F] hover:bg-[#FCE9A6] text-[#071D17] text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Share2 className="w-3 h-3" />
              <span>{isEn ? 'Share Sadaqah' : 'مشاركة التطبيق'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
