import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Bluetooth, BookOpen, Car, CheckCircle2, Clock, Compass, LayoutGrid, Mic, Moon, Music2, Navigation, PauseCircle, Phone, PhoneCall, Play, RotateCcw, ShieldAlert, ShieldCheck, Square, Upload, UserCheck, Volume2, VolumeX, X } from 'lucide-react';
import {
  DEFAULT_RULES,
  DEFAULT_SIGNALS,
  evaluateContext,
} from './engine/contextEngine';
import { getScenarios } from './engine/scenarios';
import { useRealSensors } from './hooks/useRealSensors';
import {
  ActiveAudioTrack,
  AppLanguage,
  BluetoothState,
  DecisionLogEntry,
  DuaaStatus,
  EngineRules,
  EngineState,
  EngineTiming,
  ScenarioPreset,
  Signals,
} from './types/context';
import {
  DEFAULT_DUAA_RECITER,
  DUAA_RETURN_APPEND_TEXT,
  DUAA_SAFAR_TEXT,
  DUAA_SAFAR_TITLE,
  playDuaaSafar,
  stopDuaaPlayback,
} from './utils/audioCue';
import { DecisionDiagram } from './components/DecisionDiagram';
import { RulesAndMobileView } from './components/RulesAndMobileView';
import { AndroidProjectView } from './components/AndroidProjectView';
import { LogoMark } from './components/LogoMark';
import { EmeraldSacredStage } from './components/EmeraldSacredStage';
import { UiDesignGallery } from './components/UiDesignGallery';

type ActiveTab = 'lab' | 'diagram' | 'rules' | 'android';

function formatNowTime(): string {
  const d = new Date();
  return d.toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatAudioSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function loadSavedRules(): EngineRules {
  try {
    const raw = localStorage.getItem('drivesense_rules_v2');
    if (!raw) return DEFAULT_RULES;
    return { ...DEFAULT_RULES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_RULES;
  }
}

function loadSavedCount(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function loadSavedLanguage(): AppLanguage {
  try {
    const raw = localStorage.getItem('drivesense_lang');
    return raw === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export default function App() {
  const [lang, setLang] = useState<AppLanguage>(loadSavedLanguage);
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<ActiveTab>('lab');
  const [signals, setSignals] = useState<Signals>(DEFAULT_SIGNALS);
  const [rules, setRules] = useState<EngineRules>(loadSavedRules);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showDesignGallery, setShowDesignGallery] = useState<boolean>(false);
  const [now, setNow] = useState<number>(() => Date.now());

  const [timing, setTiming] = useState<EngineTiming>({
    motionSatisfiedSince: null,
    callEndedAt: null,
    lastDisconnectedAt: null,
    lastDuaaPlayedAt: null,
    confirmedDriving: false,
  });

  const [logs, setLogs] = useState<DecisionLogEntry[]>(() => [
    {
      id: 'init-1',
      timestamp: formatNowTime(),
      state: 'IDLE',
      title: loadSavedLanguage() === 'en' ? 'Ready to Test' : 'جاهز للاختبار',
      detail:
        loadSavedLanguage() === 'en'
          ? 'Toggle signals manually or run a preset scenario.'
          : 'جرّب تغيير الإشارات يدوياً أو شغّل أحد السيناريوهات الجاهزة.',
      kind: 'reset',
    },
  ]);

  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [scenarioStepLabel, setScenarioStepLabel] = useState<string | null>(null);
  const [duaaStatus, setDuaaStatus] = useState<DuaaStatus>('idle');
  const [activeAudioTrack, setActiveAudioTrack] =
    useState<ActiveAudioTrack>('duaa_safar');
  const [duaaPlayedThisTrip, setDuaaPlayedThisTrip] = useState<boolean>(false);
  const [customAudioUrl, setCustomAudioUrl] = useState<string | null>(null);
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [totalDuaaPlaysCount, setTotalDuaaPlaysCount] = useState<number>(() =>
    loadSavedCount('drivesense_duaa_count'),
  );
  const [tasbeehCount, setTasbeehCount] = useState<number>(() =>
    loadSavedCount('drivesense_tasbeeh_count'),
  );
  const [duaaProgress, setDuaaProgress] = useState<{
    current: number;
    duration: number;
  }>({ current: 0, duration: 0 });

  const scenarioTimersRef = useRef<number[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const prevOnCallRef = useRef<boolean>(signals.onCall);
  const prevStateRef = useRef<EngineState>('IDLE');
  const duaaStatusRef = useRef<DuaaStatus>('idle');
  duaaStatusRef.current = duaaStatus;

  // Sync document direction & language
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    try {
      localStorage.setItem('drivesense_lang', lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  // Persist custom rules & counters
  useEffect(() => {
    try {
      localStorage.setItem('drivesense_rules_v2', JSON.stringify(rules));
    } catch {
      // Ignore storage errors
    }
  }, [rules]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'drivesense_duaa_count',
        String(totalDuaaPlaysCount),
      );
      localStorage.setItem('drivesense_tasbeeh_count', String(tasbeehCount));
    } catch {
      // Ignore storage errors
    }
  }, [totalDuaaPlaysCount, tasbeehCount]);

  // Tick every 250ms so dwell countdowns and post-call grace period update smoothly
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  // Track timing transitions when signals or rules change
  useEffect(() => {
    const currentNow = Date.now();
    const isKnownCar =
      signals.bluetooth === 'my_car' || signals.bluetooth === 'family_car';
    const immediateBt = rules.triggerOnBluetoothImmediately && isKnownCar;
    const speedConfirmed =
      immediateBt || signals.speedKmh >= rules.speedThresholdKmh;
    const hasCarCandidate =
      isKnownCar || (!rules.requireKnownCarBluetooth && speedConfirmed);

    const wasOnCall = prevOnCallRef.current;
    prevOnCallRef.current = signals.onCall;

    setTiming((prev) => {
      let nextCallEndedAt = prev.callEndedAt;
      if (wasOnCall && !signals.onCall) {
        nextCallEndedAt = currentNow;
      } else if (signals.onCall) {
        nextCallEndedAt = null;
      }

      let nextMotionSince = prev.motionSatisfiedSince;
      if (
        speedConfirmed &&
        hasCarCandidate &&
        !signals.onCall &&
        signals.userOverride === 'none'
      ) {
        if (nextMotionSince === null) {
          nextMotionSince = currentNow;
        }
      } else {
        nextMotionSince = null;
      }

      let nextConfirmed = prev.confirmedDriving;
      let nextDisconnectedAt = prev.lastDisconnectedAt;
      if (
        signals.bluetooth === 'disconnected' ||
        signals.bluetooth === 'other_car' ||
        signals.userOverride !== 'none'
      ) {
        if (prev.confirmedDriving) {
          nextDisconnectedAt = currentNow;
        }
        nextConfirmed = false;
      }

      if (
        nextCallEndedAt === prev.callEndedAt &&
        nextMotionSince === prev.motionSatisfiedSince &&
        nextConfirmed === prev.confirmedDriving &&
        nextDisconnectedAt === prev.lastDisconnectedAt
      ) {
        return prev;
      }
      return {
        ...prev,
        callEndedAt: nextCallEndedAt,
        motionSatisfiedSince: nextMotionSince,
        confirmedDriving: nextConfirmed,
        lastDisconnectedAt: nextDisconnectedAt,
      };
    });
  }, [
    signals.bluetooth,
    signals.speedKmh,
    signals.onCall,
    signals.userOverride,
    rules.speedThresholdKmh,
    rules.requireKnownCarBluetooth,
    rules.triggerOnBluetoothImmediately,
  ]);

  const { evaluation, nextConfirmedDriving } = useMemo(
    () => evaluateContext(signals, rules, timing, now, lang),
    [signals, rules, timing, now, lang],
  );

  // Sync confirmedDriving hysteresis when dwell completes
  useEffect(() => {
    if (nextConfirmedDriving !== timing.confirmedDriving) {
      setTiming((prev) => ({
        ...prev,
        confirmedDriving: nextConfirmedDriving,
      }));
    }
  }, [nextConfirmedDriving, timing.confirmedDriving]);

  const appendLog = useCallback(
    (entry: Omit<DecisionLogEntry, 'id' | 'timestamp'>) => {
      setLogs((prev) => [
        {
          ...entry,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: formatNowTime(),
        },
        ...prev.slice(0, 19),
      ]);
    },
    [],
  );

  const triggerDuaaPlayback = useCallback(
    (
      reasonTitle: string,
      recordForQuickStop = true,
      trackOverride?: Exclude<ActiveAudioTrack, 'custom'>,
    ) => {
      setAudioNotice(null);
      setDuaaProgress({ current: 0, duration: 0 });
      playDuaaSafar({
        customAudioUrl: trackOverride ? null : customAudioUrl,
        volumePercent: evaluation.effectiveVolumePercent,
        isReturnTrip: signals.isReturnTrip && rules.enableReturnDuaa,
        shortRidingOnly: rules.shortTripRidingOnly,
        autoContinueAdhkar: rules.autoPlayMorningEveningAdhkar,
        trackOverride,
        onTrackChange: setActiveAudioTrack,
        onStart: () => {
          setDuaaStatus('playing');
          if (!trackOverride) {
            setDuaaPlayedThisTrip(true);
            setTotalDuaaPlaysCount((c) => c + 1);
          }
          if (recordForQuickStop) {
            setTiming((prev) => ({ ...prev, lastDuaaPlayedAt: Date.now() }));
          }
        },
        onProgress: (current, duration) => {
          setDuaaProgress({ current, duration });
        },
        onEnd: () => {
          setDuaaStatus((curr) => (curr === 'playing' ? 'completed' : curr));
        },
        onError: (msg) => {
          setAudioNotice(msg);
        },
      });
      appendLog({
        state: 'ACTIVE_DRIVING',
        title: reasonTitle,
        detail: customAudioName && !trackOverride
          ? isEn
            ? `Playing custom audio (${customAudioName}) at ${evaluation.effectiveVolumePercent}% volume.`
            : `تشغيل الملف الصوتي (${customAudioName}) بمستوى صوت ${evaluation.effectiveVolumePercent}%.`
          : isEn
            ? `Playing Sheikh Mishary Rashid Alafasy (${trackOverride || (rules.shortTripRidingOnly ? 'duaa_riding' : 'duaa_safar')}) at ${evaluation.effectiveVolumePercent}% volume.`
            : `تشغيل ${DEFAULT_DUAA_RECITER} بمستوى صوت ${evaluation.effectiveVolumePercent}%.`,
        kind: 'activated',
      });
    },
    [
      appendLog,
      customAudioName,
      customAudioUrl,
      evaluation.effectiveVolumePercent,
      isEn,
      rules.autoPlayMorningEveningAdhkar,
      rules.enableReturnDuaa,
      rules.shortTripRidingOnly,
      signals.isReturnTrip,
    ],
  );

  const handleShareApp = useCallback(async () => {
    const shareText = isEn
      ? 'Duaa AlSafar Smart — Auto Travel Duaa & Adhkar by Sheikh Mishary Rashid Alafasy. Ongoing Sadaqah Jariyah for Gaber Mohamed Mehany. Please pray for his mercy and forgiveness.'
      : 'تطبيق دعاء السفر الذكي — تشغيل تلقائي لدعاء السفر وأذكار الصباح والمساء بصوت الشيخ مشاري راشد العفاسي. صدقة جارية على روح والدي الحاج جابر محمد مهني رحمه الله.';
    try {
      if (navigator.share) {
        await navigator.share({
          title: isEn ? 'Duaa AlSafar Smart' : 'دعاء السفر الذكي',
          text: shareText,
          url: window.location.href,
        });
        setShareNotice(isEn ? 'Shared with gratitude' : 'جزاك الله خيراً على المشاركة');
      } else {
        await navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
        setShareNotice(
          isEn
            ? 'Sadaqah message copied to clipboard'
            : 'تم نسخ رسالة الصدقة الجارية والرابط للمشاركة',
        );
      }
    } catch {
      try {
        await navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
        setShareNotice(
          isEn
            ? 'Sadaqah message copied to clipboard'
            : 'تم نسخ رسالة الصدقة الجارية والرابط للمشاركة',
        );
      } catch {
        setShareNotice(null);
      }
    }
    window.setTimeout(() => setShareNotice(null), 3500);
  }, [isEn]);

  // Reset trip-once flag when disconnecting from car
  useEffect(() => {
    if (
      signals.bluetooth === 'disconnected' ||
      signals.bluetooth === 'other_car'
    ) {
      setDuaaPlayedThisTrip(false);
      if (duaaStatusRef.current === 'completed') {
        setDuaaStatus('idle');
      }
    }
  }, [signals.bluetooth]);

  // Immediately stop Duaa if an incoming call starts or driving state exits
  useEffect(() => {
    if (signals.onCall && duaaStatusRef.current === 'playing') {
      stopDuaaPlayback();
      setDuaaStatus('interrupted_by_call');
      setDuaaPlayedThisTrip(false);
      appendLog({
        state: 'CALL_DEFERRED',
        title: isEn
          ? 'Duaa stopped immediately for call'
          : 'إيقاف دعاء السفر فوراً لوجود مكالمة',
        detail: isEn
          ? 'Recitation paused automatically when the call started.'
          : 'تم قطع التلاوة تلقائياً فور بدء المكالمة وسيُستكمل بعد انتهائها.',
        kind: 'blocked',
      });
    }
  }, [signals.onCall, appendLog, isEn]);

  // React to state transitions: log decisions & trigger Duaa Al-Safar only when genuinely safe
  useEffect(() => {
    const prevState = prevStateRef.current;
    if (evaluation.state === prevState) return;
    prevStateRef.current = evaluation.state;

    const kind: DecisionLogEntry['kind'] =
      evaluation.state === 'ACTIVE_DRIVING'
        ? 'activated'
        : evaluation.state === 'CALL_DEFERRED' ||
            evaluation.state === 'PASSENGER_PAUSED'
          ? 'blocked'
          : evaluation.state === 'STANDBY'
            ? 'standby'
            : 'reset';

    appendLog({
      state: evaluation.state,
      title: evaluation.headline,
      detail: evaluation.reason,
      kind,
    });

    if (
      evaluation.state === 'ACTIVE_DRIVING' &&
      soundEnabled &&
      evaluation.audioAllowed
    ) {
      if (evaluation.withinQuickStopGrace) {
        setDuaaPlayedThisTrip(true);
        setDuaaStatus('completed');
        appendLog({
          state: 'ACTIVE_DRIVING',
          title: isEn
            ? 'Skipped Duaa replay (Quick-Stop Grace)'
            : 'تخطي إعادة الدعاء (مهلة التوقف السريع)',
          detail: isEn
            ? `Less than ${rules.quickStopGraceMinutes}m since last Duaa — skipping replay.`
            : `لم تمر ${rules.quickStopGraceMinutes} دقيقة منذ آخر تلاوة — لن يُعاد الدعاء بعد التوقف السريع.`,
          kind: 'standby',
        });
      } else if (!rules.playOncePerTrip || !duaaPlayedThisTrip) {
        triggerDuaaPlayback(
          isEn ? 'Auto-playing Travel Duaa' : 'تشغيل دعاء السفر تلقائياً',
          true,
        );
      }
    }
  }, [
    evaluation.state,
    evaluation.headline,
    evaluation.reason,
    evaluation.audioAllowed,
    evaluation.withinQuickStopGrace,
    soundEnabled,
    rules.playOncePerTrip,
    rules.quickStopGraceMinutes,
    duaaPlayedThisTrip,
    triggerDuaaPlayback,
    appendLog,
    isEn,
  ]);

  const stopScenario = useCallback(() => {
    scenarioTimersRef.current.forEach((id) => window.clearTimeout(id));
    scenarioTimersRef.current = [];
    setActiveScenarioId(null);
    setScenarioStepLabel(null);
  }, []);

  const updateSignals = useCallback(
    (patch: Partial<Signals>, manual = true) => {
      if (manual) {
        stopScenario();
      }
      setSignals((prev) => ({ ...prev, ...patch }));
    },
    [stopScenario],
  );

  const handleVoiceFromSensor = useCallback((active: boolean) => {
    setSignals((prev) =>
      prev.voiceActivity === active ? prev : { ...prev, voiceActivity: active },
    );
  }, []);

  const handleSpeedFromSensor = useCallback((speedKmh: number) => {
    setSignals((prev) =>
      prev.speedKmh === speedKmh ? prev : { ...prev, speedKmh },
    );
  }, []);

  const handleChargingFromSensor = useCallback((charging: boolean) => {
    setSignals((prev) =>
      prev.charging === charging ? prev : { ...prev, charging },
    );
  }, []);

  const sensors = useRealSensors({
    onVoiceActivityChange: handleVoiceFromSensor,
    onSpeedChange: handleSpeedFromSensor,
    onChargingChange: handleChargingFromSensor,
  });

  const runScenario = useCallback(
    (preset: ScenarioPreset) => {
      stopScenario();
      setTiming({
        motionSatisfiedSince: null,
        callEndedAt: null,
        lastDisconnectedAt: null,
        lastDuaaPlayedAt: null,
        confirmedDriving: false,
      });
      setDuaaPlayedThisTrip(false);
      setActiveScenarioId(preset.id);

      const timers: number[] = [];
      preset.steps.forEach((step, idx) => {
        const timerId = window.setTimeout(() => {
          setScenarioStepLabel(
            isEn
              ? `Step ${idx + 1} of ${preset.steps.length}: ${step.label}`
              : `الخطوة ${idx + 1} من ${preset.steps.length}: ${step.label}`,
          );
          setSignals((prev) => ({ ...prev, ...step.patch }));

          if (idx === preset.steps.length - 1) {
            const doneTimer = window.setTimeout(() => {
              setActiveScenarioId(null);
              setScenarioStepLabel(null);
            }, 5000);
            scenarioTimersRef.current.push(doneTimer);
          }
        }, step.delayMs);
        timers.push(timerId);
      });
      scenarioTimersRef.current = timers;
    },
    [stopScenario, isEn],
  );

  const resetSession = useCallback(() => {
    stopScenario();
    stopDuaaPlayback();
    setSignals(DEFAULT_SIGNALS);
    setTiming({
      motionSatisfiedSince: null,
      callEndedAt: null,
      lastDisconnectedAt: null,
      lastDuaaPlayedAt: null,
      confirmedDriving: false,
    });
    setDuaaStatus('idle');
    setDuaaPlayedThisTrip(false);
    setAudioNotice(null);
    prevStateRef.current = 'IDLE';
    setLogs([
      {
        id: `reset-${Date.now()}`,
        timestamp: formatNowTime(),
        state: 'IDLE',
        title: isEn ? 'Session Reset' : 'تمت إعادة ضبط الجلسة',
        detail: isEn
          ? 'All signals restored to default outside-car state.'
          : 'جميع الإشارات عادت إلى الوضع الافتراضي خارج السيارة.',
        kind: 'reset',
      },
    ]);
  }, [stopScenario, isEn]);

  const handleUploadCustomAudio = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (customAudioUrl) {
        URL.revokeObjectURL(customAudioUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      setCustomAudioUrl(nextUrl);
      setCustomAudioName(file.name);
      setAudioNotice(null);
    },
    [customAudioUrl],
  );

  const clearCustomAudio = useCallback(() => {
    stopDuaaPlayback();
    setDuaaStatus('idle');
    if (customAudioUrl) {
      URL.revokeObjectURL(customAudioUrl);
    }
    setCustomAudioUrl(null);
    setCustomAudioName(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [customAudioUrl]);

  useEffect(() => {
    return () => {
      scenarioTimersRef.current.forEach((id) => window.clearTimeout(id));
      stopDuaaPlayback();
    };
  }, []);

  const stateAppearance = useMemo(() => {
    switch (evaluation.state) {
      case 'ACTIVE_DRIVING':
        return {
          border: 'border-emerald-500/40',
          bg: 'bg-emerald-500/[0.06]',
          accentText: 'text-emerald-400',
          bar: 'bg-emerald-500',
          icon: <Car className="w-6 h-6 text-emerald-400 shrink-0" />,
          label: isEn ? 'Active' : 'مُفعّل',
        };
      case 'CALL_DEFERRED':
        return {
          border: 'border-rose-500/40',
          bg: 'bg-rose-500/[0.06]',
          accentText: 'text-rose-400',
          bar: 'bg-rose-500',
          icon: <PhoneCall className="w-6 h-6 text-rose-400 shrink-0" />,
          label: isEn ? 'Blocked for Call' : 'محجوب للمكالمة',
        };
      case 'STANDBY':
        return {
          border: 'border-amber-500/40',
          bg: 'bg-amber-500/[0.06]',
          accentText: 'text-amber-400',
          bar: 'bg-amber-500',
          icon: <Clock className="w-6 h-6 text-amber-400 shrink-0" />,
          label: isEn ? 'Silent Standby' : 'استعداد صامت',
        };
      case 'PASSENGER_PAUSED':
        return {
          border: 'border-slate-700',
          bg: 'bg-slate-800/40',
          accentText: 'text-slate-300',
          bar: 'bg-slate-500',
          icon: <UserCheck className="w-6 h-6 text-slate-300 shrink-0" />,
          label: isEn ? 'Passenger Paused' : 'متوقف كراكب',
        };
      default:
        return {
          border: 'border-slate-800',
          bg: 'bg-[#121824]',
          accentText: 'text-sky-400',
          bar: 'bg-sky-500',
          icon: <Compass className="w-6 h-6 text-sky-400 shrink-0" />,
          label: isEn ? 'Idle' : 'خامل',
        };
    }
  }, [evaluation.state, isEn]);

  const scenarios = useMemo(() => getScenarios(lang), [lang]);

  return (
    <div className="min-h-screen bg-[#071D17] text-slate-100 flex flex-col">
      {/* Top Navigation Bar — Responsive 3-Zone Header */}
      <header className="border-b border-[#C9A961]/30 bg-[#071D17]/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Lockup with Custom Logo */}
          <button
            type="button"
            onClick={() => setActiveTab('lab')}
            className="inline-flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight text-[#F4DC94] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogoMark className="w-8 h-8 shrink-0" />
            <span>{isEn ? 'Duaa AlSafar Smart' : 'دعاء السفر الذكي'}</span>
          </button>

          {/* Zone 2 (Desktop): Concise single-line navigation links */}
          <nav
            aria-label={isEn ? 'Main Navigation' : 'التنقل الرئيسي'}
            className="hidden md:flex items-center gap-5"
          >
            <button
              type="button"
              onClick={() => setActiveTab('lab')}
              className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'lab'
                  ? 'border-[#E6CA82] text-[#F4DC94]'
                  : 'border-transparent text-[#9CC4B5] hover:text-[#F4DC94]'
              }`}
            >
              {isEn ? 'Interactive Lab' : 'المختبر التفاعلي'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('diagram')}
              className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'diagram'
                  ? 'border-[#E6CA82] text-[#F4DC94]'
                  : 'border-transparent text-[#9CC4B5] hover:text-[#F4DC94]'
              }`}
            >
              {isEn ? 'Decision Map' : 'خريطة القرار'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rules')}
              className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'rules'
                  ? 'border-[#E6CA82] text-[#F4DC94]'
                  : 'border-transparent text-[#9CC4B5] hover:text-[#F4DC94]'
              }`}
            >
              {isEn ? 'Rules & Mobile' : 'القواعد والموبايل'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('android')}
              className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'android'
                  ? 'border-[#E6CA82] text-[#F4DC94]'
                  : 'border-transparent text-[#9CC4B5] hover:text-[#F4DC94]'
              }`}
            >
              {isEn ? 'Android Project' : 'مشروع الأندرويد'}
            </button>
          </nav>

          {/* Zone 3: Language Switcher & Reset Action */}
          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#E6CA82] bg-[#0A2720] hover:bg-[#0F352B] border border-[#C9A961]/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              {isEn ? 'العربية' : 'English'}
            </button>

            <button
              type="button"
              onClick={resetSession}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F4DC94] bg-[#0A2720] hover:bg-[#0F352B] border border-[#C9A961]/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {isEn ? 'Reset' : 'إعادة ضبط'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Sub-Navigation (prevents clipping on narrow screens) */}
        <nav
          aria-label={isEn ? 'Mobile Navigation' : 'التنقل على الهاتف'}
          className="flex md:hidden items-center justify-between gap-2 px-4 border-t border-[#C9A961]/20 overflow-x-auto"
        >
          {(
            [
              { id: 'lab', ar: 'الرئيسية والمختبر', en: 'Cockpit & Lab' },
              { id: 'diagram', ar: 'خريطة القرار', en: 'Decision Map' },
              { id: 'rules', ar: 'القواعد والموبايل', en: 'Rules' },
              { id: 'android', ar: 'مشروع الأندرويد', en: 'Android APK' },
            ] as { id: ActiveTab; ar: string; en: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2.5 px-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#E6CA82] text-[#F4DC94]'
                  : 'border-transparent text-[#9CC4B5] hover:text-[#F4DC94]'
              }`}
            >
              {isEn ? tab.en : tab.ar}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {activeTab === 'diagram' ? (
          <DecisionDiagram
            signals={signals}
            evaluation={evaluation}
            lang={lang}
          />
        ) : activeTab === 'rules' ? (
          <RulesAndMobileView
            rules={rules}
            lang={lang}
            onUpdateRules={(patch) =>
              setRules((prev) => ({ ...prev, ...patch }))
            }
            onResetRules={() => setRules(DEFAULT_RULES)}
          />
        ) : activeTab === 'android' ? (
          <AndroidProjectView lang={lang} />
        ) : (
          <>
            {showDesignGallery && (
              <UiDesignGallery
                lang={lang}
                onClose={() => setShowDesignGallery(false)}
              />
            )}

            <EmeraldSacredStage
              lang={lang}
              signals={signals}
              rules={rules}
              evaluation={evaluation}
              duaaStatus={duaaStatus}
              activeAudioTrack={activeAudioTrack}
              duaaProgress={duaaProgress}
              soundEnabled={soundEnabled}
              customAudioName={customAudioName}
              totalDuaaPlaysCount={totalDuaaPlaysCount}
              tasbeehCount={tasbeehCount}
              shareNotice={shareNotice}
              gpsEnabled={sensors.gpsEnabled}
              onToggleSound={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (!next) {
                  stopDuaaPlayback();
                  setDuaaStatus('idle');
                }
              }}
              onPlayDuaa={() =>
                triggerDuaaPlayback(
                  isEn
                    ? 'Manual Travel Duaa playback'
                    : 'تشغيل دعاء السفر يدوياً',
                  false,
                )
              }
              onPlayTrack={(track) =>
                triggerDuaaPlayback(
                  isEn ? `Playing ${track}` : `تشغيل المقطع (${track})`,
                  false,
                  track,
                )
              }
              onStopDuaa={() => {
                stopDuaaPlayback();
                setDuaaStatus('completed');
              }}
              onPickAudio={() => fileInputRef.current?.click()}
              onClearCustomAudio={clearCustomAudio}
              onUpdateSignals={(patch) => updateSignals(patch)}
              onIncrementTasbeeh={() => setTasbeehCount((c) => c + 1)}
              onResetTasbeeh={() => setTasbeehCount(0)}
              onShareApp={handleShareApp}
              onToggleGps={sensors.toggleGps}
            />

            {/* Intro Headline & Quick Settings */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-50 [text-wrap:balance]">
                  {isEn
                    ? 'Auto-Play Travel Duaa When Driving Starts'
                    : 'تشغيل دعاء السفر تلقائياً عند بدء القيادة'}
                </h1>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {isEn
                    ? 'Plays Travel Duaa only after confirming you entered your own car and started moving, while blocking or pausing immediately during calls.'
                    : 'يشتغل دعاء السفر فقط عندما يتأكد المحرك من ركوبك سيارتك وانطلاقها، ويمتنع تماماً أو يتوقف فوراً إذا كنت في مكالمة.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowDesignGallery((prev) => !prev)}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showDesignGallery
                      ? 'bg-sky-500/15 border-sky-500/50 text-sky-200'
                      : 'bg-[#101723] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                  {isEn ? 'App UI Designs (4)' : 'تصاميم التطبيق (4)'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    if (!next) {
                      stopDuaaPlayback();
                      setDuaaStatus('idle');
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    soundEnabled
                      ? 'bg-sky-500/10 border-sky-500/40 text-sky-300'
                      : 'bg-[#101723] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                  {soundEnabled
                    ? isEn
                      ? 'Auto Duaa Audio Enabled'
                      : 'التشغيل الصوتي للدعاء مُفعل'
                    : isEn
                      ? 'Audio Muted'
                      : 'التشغيل الصوتي صامت'}
                </button>
              </div>
            </div>

            {/* Active Scenario Playback Notice */}
            {activeScenarioId && scenarioStepLabel && (
              <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-sm text-sky-100">
                  <Play className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>{scenarioStepLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={stopScenario}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-200 bg-sky-950/70 hover:bg-sky-900 rounded-md border border-sky-500/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="w-3 h-3" />
                  {isEn ? 'Stop Scenario' : 'إيقاف السيناريو'}
                </button>
              </div>
            )}

            {/* Primary 2-Column Split Stage */}
            <div className="grid gap-6 lg:grid-cols-12 items-stretch">
              {/* Right Column (7 cols): Live Decision & Safety Gates */}
              <section
                aria-label="قرار المحرك وبوابات الأمان"
                className={`lg:col-span-7 rounded-xl border ${stateAppearance.border} ${stateAppearance.bg} p-6 flex flex-col justify-between gap-6 transition-colors duration-200`}
              >
                <div className="space-y-6">
                  {/* State Headline */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="mt-0.5">{stateAppearance.icon}</div>
                      <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className={`font-semibold ${stateAppearance.accentText}`}>
                        {stateAppearance.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isEn ? 'Audio:' : 'الصوت:'}{' '}
                        {evaluation.audioAllowed
                          ? isEn
                            ? 'Allowed'
                            : 'مسموح'
                          : isEn
                            ? 'Blocked'
                            : 'محجوب'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isEn ? 'UI:' : 'الواجهة:'}{' '}
                        {evaluation.uiReady
                          ? isEn
                            ? 'Ready'
                            : 'جاهزة'
                          : isEn
                            ? 'Idle'
                            : 'خاملة'}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-semibold text-slate-50">
                      {evaluation.headline}
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                      {evaluation.reason}
                    </p>
                  </div>
                </div>
              </div>

              {/* Dwell / Grace Progress Bar when waiting */}
              {(evaluation.state === 'STANDBY' ||
                (evaluation.state === 'CALL_DEFERRED' &&
                  evaluation.remainingSeconds > 0)) && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      {isEn ? 'Auto-Check Progress' : 'تقدم التحقق التلقائي'}
                    </span>
                    <span className="font-mono-tabular">
                      {evaluation.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${stateAppearance.bar}`}
                      style={{ width: `${evaluation.progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* 5 Safety Gates List */}
              <div className="border-t border-slate-800/80 pt-4">
                <h3 className="text-xs font-medium text-slate-400 mb-2">
                  {isEn ? 'Active Safety Gates Check' : 'فحص بوابات الأمان الحالية'}
                </h3>
                <div className="divide-y divide-slate-800/70">
                  {evaluation.gates.map((gate) => (
                    <div
                      key={gate.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        {gate.status === 'pass' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : gate.status === 'block' ? (
                          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                        ) : (
                          <PauseCircle className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                        <span className="font-medium text-slate-200">
                          {gate.label}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {gate.detail}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Duaa Al-Safar Player & Text Module */}
              <div className="border-t border-slate-800/80 pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
                    <span className="text-sm font-semibold text-slate-100">
                      {isEn ? 'Travel Duaa' : DUAA_SAFAR_TITLE}
                    </span>
                    <span className="text-xs text-slate-400">
                      ·{' '}
                      {customAudioName
                        ? customAudioName
                        : isEn
                          ? 'Sheikh Mishary Rashid Alafasy'
                          : DEFAULT_DUAA_RECITER}{' '}
                      · {isEn ? 'Volume:' : 'مستوى الصوت:'}{' '}
                      <span className="font-mono-tabular">
                        {evaluation.effectiveVolumePercent}%
                      </span>
                      {rules.nightQuietMode && signals.nightTime
                        ? isEn
                          ? ' (Night Quiet)'
                          : ' (ليلي هادئ)'
                        : ''}{' '}
                      ·{' '}
                      {duaaStatus === 'playing'
                        ? isEn
                          ? 'Playing now'
                          : 'جاري التشغيل الآن'
                        : duaaStatus === 'interrupted_by_call'
                          ? isEn
                            ? 'Paused for call'
                            : 'توقف مؤقتاً لاحترام المكالمة'
                          : duaaStatus === 'completed' || duaaPlayedThisTrip
                            ? isEn
                              ? 'Played for this trip'
                              : 'تم تشغيله لهذه الرحلة'
                            : isEn
                              ? 'Waiting for drive confirmation'
                              : 'في انتظار تأكيد القيادة'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {duaaStatus === 'playing' ? (
                      <button
                        type="button"
                        onClick={() => {
                          stopDuaaPlayback();
                          setDuaaStatus('completed');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-200 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Square className="w-3 h-3" />
                        {isEn ? 'Stop Duaa' : 'إيقاف الدعاء'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          triggerDuaaPlayback(
                            isEn
                              ? 'Manual Travel Duaa playback'
                              : 'تشغيل دعاء السفر يدوياً',
                            false,
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-200 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        {isEn ? 'Listen Now' : 'سماع الدعاء الآن'}
                      </button>
                    )}

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="audio/*"
                      onChange={handleUploadCustomAudio}
                      className="hidden"
                      id="custom-duaa-audio"
                    />
                    {customAudioName ? (
                      <button
                        type="button"
                        onClick={clearCustomAudio}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors max-w-[170px] cursor-pointer"
                        title={customAudioName}
                      >
                        <span className="truncate">{customAudioName}</span>
                        <X className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {isEn ? 'Choose Custom Audio' : 'استبدال بصوت آخر'}
                      </button>
                    )}
                  </div>
                </div>

                {evaluation.withinQuickStopGrace && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-sky-300 bg-sky-500/10 border border-sky-500/30 rounded-lg px-3 py-2">
                    <span>
                      {isEn
                        ? `Quick-stop grace (${rules.quickStopGraceMinutes}m) active — Duaa will not replay.`
                        : `مهلة التوقف السريع (${rules.quickStopGraceMinutes} د) نشطة — لن يُعاد الدعاء عند العودة السريعة.`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTiming((prev) => ({
                          ...prev,
                          lastDuaaPlayedAt: null,
                        }));
                        setDuaaPlayedThisTrip(false);
                        setDuaaStatus('idle');
                      }}
                      className="text-sky-200 underline hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      {isEn ? 'Start New Trip' : 'بدء رحلة جديدة'}
                    </button>
                  </div>
                )}

                {duaaStatus === 'playing' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-sky-300 font-mono-tabular">
                      <span>{formatAudioSeconds(duaaProgress.current)}</span>
                      <span>
                        {duaaProgress.duration > 0
                          ? formatAudioSeconds(duaaProgress.duration)
                          : '01:33'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-all duration-200"
                        style={{
                          width: `${
                            duaaProgress.duration > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (duaaProgress.current /
                                      duaaProgress.duration) *
                                      100,
                                  ),
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <p
                  dir="rtl"
                  className="text-xs sm:text-[13px] leading-relaxed text-slate-300 bg-slate-900/50 border border-slate-800/80 rounded-lg p-3.5 text-right"
                >
                  {DUAA_SAFAR_TEXT}
                  {signals.isReturnTrip && rules.enableReturnDuaa
                    ? ` ${DUAA_RETURN_APPEND_TEXT}`
                    : ''}
                </p>

                {audioNotice && (
                  <p className="text-xs text-amber-300">{audioNotice}</p>
                )}
              </div>
            </div>

            {/* Quick Human Override Actions */}
            <div className="border-t border-slate-800/80 pt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  updateSignals({
                    userOverride:
                      signals.userOverride === 'passenger' ? 'none' : 'passenger',
                  })
                }
                className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  signals.userOverride === 'passenger'
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-900/70 text-slate-200 border-slate-700 hover:border-slate-600'
                }`}
              >
                {signals.userOverride === 'passenger'
                  ? isEn
                    ? 'Exit Passenger Mode'
                    : 'إلغاء وضع الراكب'
                  : isEn
                    ? "I'm a Passenger (Stop)"
                    : 'أنا راكب (أوقف فوراً)'}
              </button>

              <button
                type="button"
                onClick={() =>
                  updateSignals({
                    userOverride:
                      signals.userOverride === 'snoozed' ? 'none' : 'snoozed',
                  })
                }
                className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  signals.userOverride === 'snoozed'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900/70 text-slate-200 border-slate-700 hover:border-slate-600'
                }`}
              >
                {signals.userOverride === 'snoozed'
                  ? isEn
                    ? 'Resume Auto-Play'
                    : 'إلغاء التأجيل'
                  : isEn
                    ? 'Snooze Temporarily'
                    : 'تأجيل مؤقت'}
              </button>
            </div>
          </section>

          {/* Left Column (5 cols): Interactive Signal Controls & Real Sensors */}
          <section
            aria-label={
              isEn ? 'Signals & Device Sensors' : 'محاكاة الإشارات وحساسات الجهاز'
            }
            className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#121824] p-6 flex flex-col justify-between gap-6"
          >
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-100">
                  {isEn ? 'Phone & Car Signals' : 'إشارات الموبايل والسيارة'}
                </h2>
                <p className="text-xs text-slate-400">
                  {isEn
                    ? 'Adjust any signal to test the context engine live.'
                    : 'حرّك أي إشارة لاختبار رد فعل المحرك لحظياً.'}
                </p>
              </div>

              {/* Bluetooth 4-Way Multi-Car Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Bluetooth className="w-3.5 h-3.5 text-sky-400" />
                    {isEn
                      ? 'Bluetooth Connection (Multi-Car)'
                      : 'اتصال البلوتوث (دعم أكثر من سيارة)'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                  {(
                    [
                      {
                        id: 'disconnected',
                        label: isEn ? 'Disconnected' : 'غير متصل',
                      },
                      { id: 'my_car', label: isEn ? 'My Car' : 'سيارتي' },
                      {
                        id: 'family_car',
                        label: isEn ? 'Family Car' : 'سيارة العائلة',
                      },
                      {
                        id: 'other_car',
                        label: isEn ? 'Other Car' : 'سيارة أخرى',
                      },
                    ] as { id: BluetoothState; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateSignals({ bluetooth: opt.id })}
                      className={`py-2 px-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                        signals.bluetooth === opt.id
                          ? 'bg-sky-500 text-slate-950'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Speed Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="speed-slider"
                    className="text-slate-300 font-medium"
                  >
                    {isEn ? 'Movement Speed (GPS)' : 'سرعة الحركة (GPS)'}
                  </label>
                  <span className="font-mono-tabular text-sm font-semibold text-sky-400">
                    {signals.speedKmh} {isEn ? 'km/h' : 'كم/س'}
                  </span>
                </div>
                <input
                  id="speed-slider"
                  type="range"
                  min={0}
                  max={120}
                  step={1}
                  value={signals.speedKmh}
                  onChange={(e) =>
                    updateSignals({ speedKmh: Number(e.target.value) })
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-500 font-mono-tabular">
                  <span>{isEn ? '0 km/h (Parked)' : '0 كم/س (وقوف)'}</span>
                  <span>
                    {rules.speedThresholdKmh}{' '}
                    {isEn ? 'km/h (Limit)' : 'كم/س (الحد)'}
                  </span>
                  <span>{isEn ? '120 km/h' : '120 كم/س'}</span>
                </div>
              </div>

              {/* Context Signal Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => updateSignals({ onCall: !signals.onCall })}
                  className={`p-3 rounded-lg border ${isEn ? 'text-left' : 'text-right'} transition-colors cursor-pointer ${
                    signals.onCall
                      ? 'bg-rose-500/15 border-rose-500/50 text-rose-200'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      {isEn ? 'Phone Call' : 'مكالمة هاتفية'}
                    </span>
                    <PhoneCall className="w-4 h-4 shrink-0" />
                  </div>
                  <div className="mt-1 text-[11px] opacity-80">
                    {signals.onCall
                      ? isEn
                        ? 'Active now (blocks Duaa)'
                        : 'نشطة الآن (تحجب التشغيل)'
                      : isEn
                        ? 'No active call'
                        : 'لا توجد مكالمة'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateSignals({ voiceActivity: !signals.voiceActivity })
                  }
                  className={`p-3 rounded-lg border ${isEn ? 'text-left' : 'text-right'} transition-colors cursor-pointer ${
                    signals.voiceActivity
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-200'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      {isEn ? 'Cabin Speech' : 'حديث بالميكروفون'}
                    </span>
                    <Mic className="w-4 h-4 shrink-0" />
                  </div>
                  <div className="mt-1 text-[11px] opacity-80">
                    {signals.voiceActivity
                      ? isEn
                        ? 'Speaking (silent standby)'
                        : 'كلام نشط (انتظار صامت)'
                      : isEn
                        ? 'Cabin quiet'
                        : 'البيئة هادئة'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateSignals({ mediaPlaying: !signals.mediaPlaying })
                  }
                  className={`p-3 rounded-lg border ${isEn ? 'text-left' : 'text-right'} transition-colors cursor-pointer ${
                    signals.mediaPlaying
                      ? 'bg-sky-500/15 border-sky-500/40 text-sky-200'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      {isEn ? 'Quran / Media Active' : 'قرآن / صوت شغال'}
                    </span>
                    <Music2 className="w-4 h-4 shrink-0" />
                  </div>
                  <div className="mt-1 text-[11px] opacity-80">
                    {signals.mediaPlaying
                      ? rules.mediaConflictPolicy === 'wait'
                        ? isEn
                          ? 'Waits until stopped'
                          : 'ينتظر حتى يتوقف'
                        : isEn
                          ? 'Will duck temporarily'
                          : 'سيتم خفضه مؤقتاً'
                      : isEn
                        ? 'No audio playing'
                        : 'لا يوجد صوت آخر'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateSignals({ nightTime: !signals.nightTime })
                  }
                  className={`p-3 rounded-lg border ${isEn ? 'text-left' : 'text-right'} transition-colors cursor-pointer ${
                    signals.nightTime
                      ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      {isEn ? 'Night Hours (12–5 AM)' : 'وقت الليل (12 ص - 5 ص)'}
                    </span>
                    <Moon className="w-4 h-4 shrink-0" />
                  </div>
                  <div className="mt-1 text-[11px] opacity-80">
                    {signals.nightTime
                      ? isEn
                        ? `Soft volume (${rules.nightVolumePercent}%)`
                        : `صوت هادئ (${rules.nightVolumePercent}%) للنائمين`
                      : isEn
                        ? 'Daytime normal volume'
                        : 'نهار / صوت عادي'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateSignals({ isReturnTrip: !signals.isReturnTrip })
                  }
                  className={`sm:col-span-2 p-3 rounded-lg border ${isEn ? 'text-left' : 'text-right'} transition-colors cursor-pointer ${
                    signals.isReturnTrip
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      {isEn ? 'Return Trip' : 'رحلة عودة من السفر'}
                    </span>
                    <Car className="w-4 h-4 shrink-0" />
                  </div>
                  <div className="mt-1 text-[11px] opacity-80">
                    {signals.isReturnTrip
                      ? isEn
                        ? 'Appends return Sunnah phrase (Ayiboon Ta’iboon...)'
                        : 'يُضاف ذكر العودة: آيبون تائبون عابدون لربنا حامدون'
                      : isEn
                        ? 'Standard outbound trip'
                        : 'رحلة ذهاب عادية'}
                  </div>
                </button>
              </div>
            </div>

            {/* Real Hardware Sensors Section */}
            <div className="border-t border-slate-800 pt-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">
                  {isEn
                    ? 'Test with Real Hardware Sensors'
                    : 'تجربة بحساسات جهازك الحقيقية'}
                </span>
                {sensors.batterySupported && (
                  <span className="text-[11px] text-slate-400">
                    {isEn ? 'Charger auto-read' : 'الشاحن يُقرأ تلقائياً'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={sensors.toggleMic}
                  className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    sensors.micEnabled
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5 shrink-0" />
                  {sensors.micEnabled
                    ? isEn
                      ? 'Stop Live Mic'
                      : 'إيقاف الميكروفون'
                    : isEn
                      ? 'Enable Live Mic'
                      : 'تفعيل الميكروفون الحي'}
                </button>

                <button
                  type="button"
                  onClick={sensors.toggleGps}
                  className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    sensors.gpsEnabled
                      ? 'bg-sky-500/15 border-sky-500/40 text-sky-200'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <Navigation className="w-3.5 h-3.5 shrink-0" />
                  {sensors.gpsEnabled
                    ? isEn
                      ? 'Stop Live GPS'
                      : 'إيقاف GPS الحي'
                    : isEn
                      ? 'Read Live GPS Speed'
                      : 'قراءة سرعة GPS'}
                </button>
              </div>

              {sensors.micEnabled && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {isEn
                        ? 'Captured Audio Level (speak to test)'
                        : 'مستوى الصوت الملتقط (تحدث للتجربة)'}
                    </span>
                    <span className="font-mono-tabular">
                      {sensors.micLevel}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-100 ${
                        sensors.micLevel >= 14 ? 'bg-amber-400' : 'bg-slate-500'
                      }`}
                      style={{ width: `${sensors.micLevel}%` }}
                    />
                  </div>
                </div>
              )}

              {sensors.gpsEnabled && (
                <p className="text-[11px] text-sky-300">
                  {isEn ? 'Live GPS active' : 'الـ GPS نشط الآن'}
                  {sensors.gpsAccuracy !== null
                    ? isEn
                      ? ` (Accuracy ±${sensors.gpsAccuracy}m)`
                      : ` (دقة الموقع ±${sensors.gpsAccuracy} م)`
                    : ''}
                </p>
              )}

              {(sensors.micError || sensors.gpsError) && (
                <p className="text-[11px] text-rose-400">
                  {sensors.micError || sensors.gpsError}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Bottom Row: Preset Scenarios & Decision Log */}
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Scenarios (7 cols) */}
          <section
            aria-label={isEn ? 'Preset Test Scenarios' : 'سيناريوهات اختبار واقعية'}
            className="lg:col-span-7 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-100">
                {isEn
                  ? 'Test Real-World Scenarios in One Click'
                  : 'جرّب سيناريوهات واقعية بضغطة واحدة'}
              </h2>
              <p className="text-xs text-slate-400">
                {isEn
                  ? 'Each scenario simulates real step-by-step events to verify accuracy.'
                  : 'كل سيناريو يحاكي تتابع الأحداث الحقيقي خطوة بخطوة لتتأكد من دقة القرار.'}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {scenarios.map((preset) => {
                const isActive = activeScenarioId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => runScenario(preset)}
                    className={`${isEn ? 'text-left' : 'text-right'} rounded-xl border p-5 transition-colors flex flex-col justify-between gap-3 cursor-pointer ${
                      isActive
                        ? 'border-sky-500/60 bg-sky-500/10'
                        : 'border-slate-800 bg-[#121824] hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span>
                          {preset.steps.length} {isEn ? 'steps' : 'خطوات'}
                        </span>
                        <span className="text-sky-400 font-medium flex items-center gap-1">
                          <Play className="w-3 h-3" />
                          {isActive
                            ? isEn
                              ? 'Running'
                              : 'قيد التشغيل'
                            : isEn
                              ? 'Run'
                              : 'تشغيل'}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-100 leading-snug">
                        {preset.title}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {preset.summary}
                      </p>
                    </div>

                    <div className="border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-300 flex items-start gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{preset.expectedOutcome}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Decision Trace Log (5 cols) */}
          <section
            aria-label={isEn ? 'Engine Decision Log' : 'سجل قرارات المحرك'}
            className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#121824] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-100">
                {isEn ? 'Live Decision Log' : 'سجل القرارات اللحظي'}
              </h2>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                {isEn ? 'Clear' : 'مسح السجل'}
              </button>
            </div>

            {logs.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm text-slate-400">
                  {isEn ? 'Log is currently empty.' : 'السجل فارغ حالياً.'}
                </p>
                <p className="text-xs text-slate-500">
                  {isEn
                    ? 'Change any signal or run a scenario to watch decisions here.'
                    : 'غيّر أي إشارة أو شغّل سيناريو لمشاهدة قرارات المحرك هنا.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70 max-h-[340px] overflow-y-auto px-1">
                {logs.map((entry) => (
                  <div key={entry.id} className="py-3 first:pt-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          entry.kind === 'activated'
                            ? 'text-emerald-400'
                            : entry.kind === 'blocked'
                              ? 'text-rose-400'
                              : entry.kind === 'standby'
                                ? 'text-amber-400'
                                : 'text-sky-400'
                        }`}
                      >
                        {entry.title}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-500">
                        {entry.timestamp}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {entry.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </>
    )}
  </main>

  {/* Dignified Sadaqah Jariyah Dedication Footer */}
  <footer className="border-t border-slate-800/80 bg-[#0B0F17] py-6 px-4 sm:px-6 lg:px-8">
    <div
      className={`max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center ${
        isEn ? 'sm:text-left' : 'sm:text-right'
      }`}
    >
      <div className="flex items-center gap-3">
        <LogoMark className="w-9 h-9 shrink-0 hidden sm:block" />
        <div className="space-y-0.5">
          <p className="text-xs sm:text-sm font-semibold text-amber-300">
            {isEn
              ? 'Ongoing Charity (Sadaqah Jariyah) for the Soul of My Late Father: Gaber Mohamed Mehany'
              : 'صدقة جارية على روح المغفور له بإذن الله والدي: جابر محمد مهني'}
          </p>
          <p className="text-xs text-slate-400">
            {isEn
              ? 'Please kindly keep him in your prayers for mercy and forgiveness'
              : 'فضلاً وليس أمراً الدعاء له بالرحمة والمغفرة'}
          </p>
        </div>
      </div>

      <div
        className={`space-y-1 text-center ${
          isEn ? 'sm:text-right' : 'sm:text-left'
        } shrink-0`}
      >
        <div className="text-xs text-slate-400 whitespace-nowrap">
          {isEn ? 'Developed by:' : 'تطوير وبرمجة:'}{' '}
          <span className="text-slate-200 font-medium">
            {isEn ? 'Mohamed Gaber' : 'محمد جابر'}
          </span>
        </div>
        <a
          href="tel:01011188337"
          className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 font-mono-tabular transition-colors"
        >
          <Phone className="w-3 h-3 shrink-0" />
          <span dir="ltr">01011188337</span>
        </a>
      </div>
    </div>
  </footer>
</div>
);
}
