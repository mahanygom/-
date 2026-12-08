import {
  AppLanguage,
  EngineEvaluation,
  EngineRules,
  EngineTiming,
  GateResult,
  Signals,
} from '../types/context';

export const DEFAULT_SIGNALS: Signals = {
  bluetooth: 'disconnected',
  speedKmh: 0,
  onCall: false,
  voiceActivity: false,
  mediaPlaying: false,
  charging: false,
  nightTime: false,
  isReturnTrip: false,
  userOverride: 'none',
};

export const DEFAULT_RULES: EngineRules = {
  speedThresholdKmh: 12,
  dwellSeconds: 3,
  postCallGraceSeconds: 4,
  quickStopGraceMinutes: 5,
  respectMicActivity: true,
  requireKnownCarBluetooth: true,
  triggerOnBluetoothImmediately: true,
  shortTripRidingOnly: false,
  autoPlayMorningEveningAdhkar: false,
  autoDeferOnCall: true,
  playOncePerTrip: true,
  mediaConflictPolicy: 'duck',
  ensureAudibleVolume: true,
  targetVolumePercent: 70,
  nightQuietMode: true,
  nightVolumePercent: 35,
  enableReturnDuaa: true,
};

export function evaluateContext(
  signals: Signals,
  rules: EngineRules,
  timing: EngineTiming,
  now: number,
  lang: AppLanguage = 'ar',
): { evaluation: EngineEvaluation; nextConfirmedDriving: boolean } {
  const isEn = lang === 'en';
  const hasKnownCarBt =
    signals.bluetooth === 'my_car' || signals.bluetooth === 'family_car';
  const hasOtherCarBt = signals.bluetooth === 'other_car';
  const immediateBt = rules.triggerOnBluetoothImmediately && hasKnownCarBt;
  const speedConfirmed =
    immediateBt || signals.speedKmh >= rules.speedThresholdKmh;
  const inCarContext =
    hasKnownCarBt || (!rules.requireKnownCarBluetooth && speedConfirmed);

  const effectiveVolumePercent =
    rules.nightQuietMode && signals.nightTime
      ? rules.nightVolumePercent
      : rules.ensureAudibleVolume
        ? rules.targetVolumePercent
        : 60;

  const withinQuickStopGrace =
    rules.quickStopGraceMinutes > 0 &&
    timing.lastDuaaPlayedAt !== null &&
    now - timing.lastDuaaPlayedAt < rules.quickStopGraceMinutes * 60 * 1000;

  const postCallElapsedSec =
    timing.callEndedAt !== null ? (now - timing.callEndedAt) / 1000 : Infinity;
  const inPostCallGrace =
    rules.autoDeferOnCall &&
    !signals.onCall &&
    timing.callEndedAt !== null &&
    postCallElapsedSec < rules.postCallGraceSeconds;
  const graceRemaining = inPostCallGrace
    ? Math.max(0, Math.ceil(rules.postCallGraceSeconds - postCallElapsedSec))
    : 0;

  const motionElapsedSec =
    timing.motionSatisfiedSince !== null
      ? (now - timing.motionSatisfiedSince) / 1000
      : 0;
  const dwellSatisfied =
    immediateBt || (speedConfirmed && motionElapsedSec >= rules.dwellSeconds);
  const dwellRemaining = speedConfirmed
    ? Math.max(0, Math.ceil(rules.dwellSeconds - motionElapsedSec))
    : rules.dwellSeconds;

  const callGate: GateResult =
    rules.autoDeferOnCall && signals.onCall
      ? {
          id: 'call',
          label: isEn ? 'Call Respect' : 'احترام المكالمة',
          status: 'block',
          detail: isEn
            ? 'Active call — Duaa playback is blocked'
            : 'مكالمة نشطة — الدعاء محجوب تماماً',
        }
      : inPostCallGrace
        ? {
            id: 'call',
            label: isEn ? 'Call Respect' : 'احترام المكالمة',
            status: 'wait',
            detail: isEn
              ? `Post-call quiet grace period (${graceRemaining}s)`
              : `فترة هدوء بعد انتهاء المكالمة (${graceRemaining} ث)`,
          }
        : {
            id: 'call',
            label: isEn ? 'Call Respect' : 'احترام المكالمة',
            status: 'pass',
            detail: isEn ? 'No active phone call' : 'لا توجد مكالمة نشطة',
          };

  const micGate: GateResult =
    rules.respectMicActivity && signals.voiceActivity
      ? {
          id: 'mic',
          label: isEn ? 'Voice Activity' : 'النشاط الصوتي',
          status: 'wait',
          detail: isEn
            ? 'Active speech detected — deferring playback'
            : 'تم رصد حديث نشط — تأجيل التشغيل',
        }
      : {
          id: 'mic',
          label: isEn ? 'Voice Activity' : 'النشاط الصوتي',
          status: 'pass',
          detail: rules.respectMicActivity
            ? isEn
              ? 'Cabin is quiet'
              : 'البيئة هادئة'
            : isEn
              ? 'Check disabled'
              : 'الفحص معطل',
        };

  const mediaGate: GateResult =
    signals.mediaPlaying && rules.mediaConflictPolicy === 'wait'
      ? {
          id: 'media',
          label: isEn ? 'Other Media' : 'الصوتيات الأخرى',
          status: 'wait',
          detail: isEn
            ? 'Quran/audio playing — waiting for it to stop'
            : 'يوجد قرآن أو صوت يعمل — بانتظار توقفه',
        }
      : signals.mediaPlaying
        ? {
            id: 'media',
            label: isEn ? 'Other Media' : 'الصوتيات الأخرى',
            status: 'pass',
            detail: isEn
              ? 'Other audio will duck temporarily during Duaa'
              : 'سيتم خفض الصوت الشغال مؤقتاً وقت الدعاء ثم إرجاعه',
          }
        : {
            id: 'media',
            label: isEn ? 'Other Media' : 'الصوتيات الأخرى',
            status: 'pass',
            detail: isEn ? 'No audio conflict' : 'لا يوجد تعارض صوتي',
          };

  const identityGate: GateResult =
    signals.userOverride === 'passenger' || signals.userOverride === 'snoozed'
      ? {
          id: 'identity',
          label: isEn ? 'Driver & Car Identity' : 'تأكيد السائق والسيارة',
          status: 'block',
          detail:
            signals.userOverride === 'passenger'
              ? isEn
                ? 'Passenger mode enabled manually'
                : 'تم اختيار وضع الراكب يدوياً'
              : isEn
                ? 'Manually snoozed'
                : 'تم تأجيل التفعيل يدوياً',
        }
      : hasOtherCarBt && rules.requireKnownCarBluetooth
        ? {
            id: 'identity',
            label: isEn ? 'Driver & Car Identity' : 'تأكيد السائق والسيارة',
            status: 'block',
            detail: isEn
              ? 'Unregistered car — auto-play disabled'
              : 'سيارة غير مسجلة — لن يتم التشغيل التلقائي',
          }
        : hasKnownCarBt
          ? {
              id: 'identity',
              label: isEn ? 'Driver & Car Identity' : 'تأكيد السائق والسيارة',
              status: 'pass',
              detail:
                signals.bluetooth === 'family_car'
                  ? isEn
                    ? 'Connected to saved Family Car'
                    : 'متصل بسيارة العائلة المسجلة'
                  : isEn
                    ? 'Connected to your trusted car Bluetooth'
                    : 'متصل ببلوتوث سيارتك الموثوق',
            }
          : inCarContext
            ? {
                id: 'identity',
                label: isEn ? 'Driver & Car Identity' : 'تأكيد السائق والسيارة',
                status: 'pass',
                detail: isEn
                  ? 'Driving motion confirmed (Bluetooth optional)'
                  : 'حركة قيادة مؤكدة (بدون اشتراط البلوتوث)',
              }
            : {
                id: 'identity',
                label: isEn ? 'Driver & Car Identity' : 'تأكيد السائق والسيارة',
                status: 'wait',
                detail: isEn
                  ? 'Not connected to any saved car'
                  : 'لا يوجد اتصال بإحدى سياراتك المسجلة',
              };

  const motionGate: GateResult =
    timing.confirmedDriving && hasKnownCarBt
      ? {
          id: 'motion',
          label: isEn ? 'Motion Confirmation' : 'تأكيد الحركة',
          status: 'pass',
          detail:
            signals.speedKmh < rules.speedThresholdKmh
              ? isEn
                ? 'Traffic stop — driving session remains active'
                : 'توقف مؤقت عند إشارة — وضع القيادة مستمر'
              : isEn
                ? `Speed confirmed (${Math.round(signals.speedKmh)} km/h)`
                : `سرعة مؤكدة (${Math.round(signals.speedKmh)} كم/س)`,
        }
      : dwellSatisfied
        ? {
            id: 'motion',
            label: isEn ? 'Motion Confirmation' : 'تأكيد الحركة',
            status: 'pass',
            detail: isEn
              ? `Exceeded ${rules.speedThresholdKmh} km/h for ${rules.dwellSeconds}s`
              : `تجاوزت ${rules.speedThresholdKmh} كم/س لمدة ${rules.dwellSeconds} ث`,
          }
        : speedConfirmed
          ? {
              id: 'motion',
              label: isEn ? 'Motion Confirmation' : 'تأكيد الحركة',
              status: 'wait',
              detail: isEn
                ? `Verifying sustained motion (${dwellRemaining}s)`
                : `جاري التحقق من استمرار الحركة (${dwellRemaining} ث)`,
            }
          : {
              id: 'motion',
              label: isEn ? 'Motion Confirmation' : 'تأكيد الحركة',
              status: 'wait',
              detail: isEn
                ? `Speed ${Math.round(signals.speedKmh)} km/h (requires ${rules.speedThresholdKmh} km/h)`
                : `السرعة ${Math.round(signals.speedKmh)} كم/س (المطلوب ${rules.speedThresholdKmh} كم/س)`,
            };

  const gates = [callGate, micGate, mediaGate, identityGate, motionGate];

  if (
    signals.userOverride === 'passenger' ||
    signals.userOverride === 'snoozed'
  ) {
    return {
      nextConfirmedDriving: false,
      evaluation: {
        state: 'PASSENGER_PAUSED',
        headline:
          signals.userOverride === 'passenger'
            ? isEn
              ? 'Paused — Passenger Mode'
              : 'متوقف — وضع الراكب'
            : isEn
              ? 'Snoozed Temporarily'
              : 'مؤجّل مؤقتاً',
        reason:
          signals.userOverride === 'passenger'
            ? isEn
              ? 'Auto-play disabled because you marked yourself as a passenger.'
              : 'أوقفت التفعيل التلقائي لأنك راكب لست السائق.'
            : isEn
              ? 'Auto-play snoozed based on your choice.'
              : 'تم تأجيل التشغيل التلقائي بناءً على اختيارك.',
        audioAllowed: false,
        uiReady: false,
        gates,
        progressPercent: 0,
        remainingSeconds: 0,
        effectiveVolumePercent,
        withinQuickStopGrace,
      },
    };
  }

  if (hasOtherCarBt && rules.requireKnownCarBluetooth) {
    return {
      nextConfirmedDriving: false,
      evaluation: {
        state: 'PASSENGER_PAUSED',
        headline: isEn
          ? 'Other Car — Silent Mode'
          : 'سيارة أخرى — وضع صامت',
        reason: isEn
          ? 'Connected to an unregistered car Bluetooth; auto-play prevented.'
          : 'الهاتف متصل ببلوتوث سيارة غير مسجلة ضمن سياراتك، لذا تم منع التشغيل التلقائي.',
        audioAllowed: false,
        uiReady: false,
        gates,
        progressPercent: 0,
        remainingSeconds: 0,
        effectiveVolumePercent,
        withinQuickStopGrace,
      },
    };
  }

  if (!inCarContext && !timing.confirmedDriving) {
    return {
      nextConfirmedDriving: false,
      evaluation: {
        state: 'IDLE',
        headline: isEn ? 'Idle — Outside Car' : 'خامل — خارج السيارة',
        reason: isEn
          ? 'No entry signal from your saved cars. Stays silent while walking.'
          : 'لا توجد إشارة دخول لإحدى سياراتك المسجلة. لن يعمل النظام أثناء المشي.',
        audioAllowed: false,
        uiReady: false,
        gates,
        progressPercent: 0,
        remainingSeconds: 0,
        effectiveVolumePercent,
        withinQuickStopGrace,
      },
    };
  }

  if (rules.autoDeferOnCall && signals.onCall) {
    return {
      nextConfirmedDriving: timing.confirmedDriving && hasKnownCarBt,
      evaluation: {
        state: 'CALL_DEFERRED',
        headline: isEn
          ? 'Silent Hold — Active Call'
          : 'انتظار صامت — مكالمة نشطة',
        reason: isEn
          ? 'Car detected, but Duaa is blocked to respect your active call.'
          : 'النظام رصد إشارة السيارة لكنه حجب الدعاء احتراماً لمكالمتك الحالية.',
        audioAllowed: false,
        uiReady: false,
        gates,
        progressPercent: 0,
        remainingSeconds: 0,
        effectiveVolumePercent,
        withinQuickStopGrace,
      },
    };
  }

  if (inPostCallGrace) {
    const pct = Math.min(
      100,
      Math.round((postCallElapsedSec / rules.postCallGraceSeconds) * 100),
    );
    return {
      nextConfirmedDriving: timing.confirmedDriving && hasKnownCarBt,
      evaluation: {
        state: 'CALL_DEFERRED',
        headline: isEn
          ? `Post-Call Quiet Grace (${graceRemaining}s)`
          : `فترة هدوء بعد المكالمة (${graceRemaining} ث)`,
        reason: isEn
          ? 'Call just ended — waiting a few seconds before reciting Duaa.'
          : 'انتهت المكالمة للتو — ينتظر النظام بضع ثوانٍ قبل تشغيل الدعاء.',
        audioAllowed: false,
        uiReady: true,
        gates,
        progressPercent: pct,
        remainingSeconds: graceRemaining,
        effectiveVolumePercent,
        withinQuickStopGrace,
      },
    };
  }

  if (
    rules.respectMicActivity &&
    signals.voiceActivity &&
    !timing.confirmedDriving
  ) {
    return {
      nextConfirmedDriving: false,
      evaluation: {
        state: 'STANDBY',
        headline: isEn
          ? 'Silent Standby — Active Speech'
          : 'استعداد صامت — حديث نشط',
        reason: isEn
          ? 'Conversation detected on microphone — waiting for quiet.'
          : 'تم رصد كلام في الميكروفون؛ ينتظر النظام هدوء الحديث قبل التشغيل.',
        audioAllowed: false,
        uiReady: true,
        gates,
        progressPercent: 35,
        remainingSeconds: 0,
        effectiveVolumePercent,
        withinQuickStopGrace,
      },
    };
  }

  if (
    signals.mediaPlaying &&
    rules.mediaConflictPolicy === 'wait' &&
    !timing.confirmedDriving
  ) {
    return {
      nextConfirmedDriving: false,
      evaluation: {
        state: 'STANDBY',
        headline: isEn
          ? 'Silent Standby — Audio Playing'
          : 'استعداد صامت — صوتيات أخرى تعمل',
        reason: isEn
          ? 'Configured not to interrupt Quran or active audio; waiting for it to stop.'
          : 'اخترت عدم مقاطعة القرآن أو الصوتيات الشغالة؛ ينتظر النظام توقفها.',
        audioAllowed: false,
        uiReady: true,
        gates,
        progressPercent: 40,
        remainingSeconds: 0,
        effectiveVolumePercent,
        withinQuickStopGrace,
      },
    };
  }

  if (timing.confirmedDriving && hasKnownCarBt) {
    return {
      nextConfirmedDriving: true,
      evaluation: {
        state: 'ACTIVE_DRIVING',
        headline: isEn ? 'Driving Mode Active' : 'وضع القيادة مُفعّل',
        reason:
          signals.speedKmh < rules.speedThresholdKmh
            ? isEn
              ? 'Car entry & drive confirmed — mode persists during brief stops.'
              : 'تم تأكيد دخولك وقيادتك مسبقاً — يستمر الوضع أثناء التوقف المؤقت.'
            : isEn
              ? 'Car entry and motion confirmed with no active call.'
              : 'تأكّد دخول السيارة والحركة الفعلية بدون مكالمة نشطة.',
        audioAllowed:
          !signals.voiceActivity &&
          !(signals.mediaPlaying && rules.mediaConflictPolicy === 'wait'),
        uiReady: true,
        gates,
        progressPercent: 100,
        remainingSeconds: 0,
        effectiveVolumePercent,
        withinQuickStopGrace,
      },
    };
  }

  if (!speedConfirmed) {
    return {
      nextConfirmedDriving: false,
      evaluation: {
        state: 'STANDBY',
        headline: isEn
          ? 'Silent Standby — Waiting for Motion'
          : 'استعداد صامت — بانتظار الحركة',
        reason: isEn
          ? `Bluetooth connected, but speed (${Math.round(signals.speedKmh)} km/h) is below driving threshold (${rules.speedThresholdKmh} km/h).`
          : `البلوتوث متصل، لكن السرعة (${Math.round(signals.speedKmh)} كم/س) لم تصل لحد القيادة (${rules.speedThresholdKmh} كم/س).`,
        audioAllowed: false,
        uiReady: true,
        gates,
        progressPercent: Math.min(
          45,
          Math.round(
            (signals.speedKmh / Math.max(1, rules.speedThresholdKmh)) * 45,
          ),
        ),
        remainingSeconds: 0,
        effectiveVolumePercent,
        withinQuickStopGrace,
      },
    };
  }

  if (!dwellSatisfied) {
    const pct = Math.min(
      95,
      Math.round(
        45 + (motionElapsedSec / Math.max(1, rules.dwellSeconds)) * 50,
      ),
    );
    return {
      nextConfirmedDriving: false,
      evaluation: {
        state: 'STANDBY',
        headline: isEn
          ? `Confirming Motion (${dwellRemaining}s)`
          : `تأكيد الحركة (${dwellRemaining} ث)`,
        reason: isEn
          ? 'Speed threshold met — verifying sustained motion before playback.'
          : 'تم تجاوز حد السرعة — يتحقق النظام من ثبات الحركة قبل التشغيل.',
        audioAllowed: false,
        uiReady: true,
        gates,
        progressPercent: pct,
        remainingSeconds: dwellRemaining,
        effectiveVolumePercent,
        withinQuickStopGrace,
      },
    };
  }

  return {
    nextConfirmedDriving: true,
    evaluation: {
      state: 'ACTIVE_DRIVING',
      headline: isEn ? 'Driving Mode Active' : 'وضع القيادة مُفعّل',
      reason: isEn
        ? 'All safety gates passed: your car is connected, motion is real, no active call.'
        : 'اكتملت جميع شروط الأمان: سيارتك متصلة، حركة حقيقية مؤكدة، ولا توجد مكالمة نشطة.',
      audioAllowed:
        !signals.voiceActivity &&
        !(signals.mediaPlaying && rules.mediaConflictPolicy === 'wait'),
      uiReady: true,
      gates,
      progressPercent: 100,
      remainingSeconds: 0,
      effectiveVolumePercent,
      withinQuickStopGrace,
    },
  };
}
