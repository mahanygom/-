import { AppLanguage, EngineRules } from '../types/context';
import { RotateCcw } from 'lucide-react';

interface RulesAndMobileViewProps {
  rules: EngineRules;
  lang: AppLanguage;
  onUpdateRules: (patch: Partial<EngineRules>) => void;
  onResetRules: () => void;
}

const MOBILE_MAPPING = [
  {
    signalAr: 'التشغيل الفوري مع بلوتوث السيارة',
    signalEn: 'Instant Trigger on Saved Car Bluetooth',
    android: 'ACL_CONNECTED + active A2DP/HFP polling with 2.2s audio routing settle',
    ios: 'Automation Trigger per saved car Bluetooth device',
  },
  {
    signalAr: 'عزل بلوتوث السيارة عن الساعة والسماعة',
    signalEn: 'Isolate Car MAC from Watch / Earbuds',
    android: 'connectedSavedCarMacs Set<String> filters non-car BT disconnects',
    ios: 'Device-specific CarPlay / BT trigger matching',
  },
  {
    signalAr: 'أذكار الصباح والمساء والركوب (مشاري العفاسي)',
    signalEn: 'Offline Morning/Evening Adhkar & Riding Duaa',
    android: 'DuaaAudioPlayer.playSequence(duaa_safar, duaa_return, adkar_sabah/masaa)',
    ios: 'AVQueuePlayer with background audio session',
  },
  {
    signalAr: 'ويدجت الشاشة الرئيسية وزر الإعدادات السريعة',
    signalEn: 'Home Widget & Quick Settings Tile',
    android: 'DuaaWidgetProvider + TileService (DuaaQuickTileService)',
    ios: 'WidgetKit + Control Center Widget',
  },
  {
    signalAr: 'حالة المكالمة النشطة واستثناء بطارية سامسونج',
    signalEn: 'Call Respect & Samsung Battery Exemption',
    android: 'AudioManager.getMode() + ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    ios: 'CallKit CXCallObserver + Low Power resilience',
  },
];

export function RulesAndMobileView({
  rules,
  lang,
  onUpdateRules,
  onResetRules,
}: RulesAndMobileViewProps) {
  const isEn = lang === 'en';

  return (
    <section className="space-y-10">
      {/* Rules Tuner */}
      <div className="rounded-xl border border-slate-800 bg-[#121824] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-slate-50">
              {isEn ? 'Smart Rules & Thresholds' : 'ضبط قواعد الذكاء والعتبات'}
            </h2>
            <p className="text-sm text-slate-400">
              {isEn
                ? 'Fine-tune detection sensitivity, volume levels, and quick-stop grace period.'
                : 'عدّل حساسية المحرك ومستويات الصوت ومهلة التوقف السريع وشاهد تأثيرها فوراً.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onResetRules}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {isEn ? 'Reset Defaults' : 'استعادة الافتراضي'}
          </button>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Sliders */}
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor="speed-threshold"
                  className="text-slate-200 font-medium"
                >
                  {isEn ? 'Driving Speed Threshold' : 'حد سرعة تأكيد القيادة'}
                </label>
                <span className="font-mono-tabular text-sky-400 font-semibold">
                  {rules.speedThresholdKmh} {isEn ? 'km/h' : 'كم/س'}
                </span>
              </div>
              <input
                id="speed-threshold"
                type="range"
                min={5}
                max={35}
                step={1}
                value={rules.speedThresholdKmh}
                onChange={(e) =>
                  onUpdateRules({ speedThresholdKmh: Number(e.target.value) })
                }
                className="w-full accent-sky-500 cursor-pointer"
              />
              <p className="text-xs text-slate-400">
                {isEn
                  ? 'Speeds below this threshold are treated as walking or parked.'
                  : 'أي سرعة أقل من هذا الحد تُعتبر مشياً أو وقوفاً بجانب السيارة.'}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor="dwell-seconds"
                  className="text-slate-200 font-medium"
                >
                  {isEn ? 'Motion Dwell Time' : 'زمن ثبات الحركة قبل التفعيل'}
                </label>
                <span className="font-mono-tabular text-sky-400 font-semibold">
                  {rules.dwellSeconds} {isEn ? 'sec' : 'ثوانٍ'}
                </span>
              </div>
              <input
                id="dwell-seconds"
                type="range"
                min={1}
                max={10}
                step={1}
                value={rules.dwellSeconds}
                onChange={(e) =>
                  onUpdateRules({ dwellSeconds: Number(e.target.value) })
                }
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor="grace-seconds"
                  className="text-slate-200 font-medium"
                >
                  {isEn
                    ? 'Post-Call Quiet Grace Period'
                    : 'فترة الهدوء بعد انتهاء المكالمة'}
                </label>
                <span className="font-mono-tabular text-sky-400 font-semibold">
                  {rules.postCallGraceSeconds} {isEn ? 'sec' : 'ثوانٍ'}
                </span>
              </div>
              <input
                id="grace-seconds"
                type="range"
                min={0}
                max={10}
                step={1}
                value={rules.postCallGraceSeconds}
                onChange={(e) =>
                  onUpdateRules({ postCallGraceSeconds: Number(e.target.value) })
                }
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor="quick-stop-minutes"
                  className="text-slate-200 font-medium"
                >
                  {isEn
                    ? 'Quick-Stop Grace (Fuel / Errand)'
                    : 'مهلة التوقف السريع (بنزينة / مشوار)'}
                </label>
                <span className="font-mono-tabular text-sky-400 font-semibold">
                  {rules.quickStopGraceMinutes} {isEn ? 'min' : 'دقيقة'}
                </span>
              </div>
              <input
                id="quick-stop-minutes"
                type="range"
                min={0}
                max={30}
                step={1}
                value={rules.quickStopGraceMinutes}
                onChange={(e) =>
                  onUpdateRules({
                    quickStopGraceMinutes: Number(e.target.value),
                  })
                }
                className="w-full accent-sky-500 cursor-pointer"
              />
              <p className="text-xs text-slate-400">
                {isEn
                  ? 'If you step out and return within this window, Duaa will not replay.'
                  : 'إذا نزلت ورجعت خلال هذه المدة، لا يعيد التطبيق تشغيل دعاء السفر من البداية.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="target-vol" className="text-slate-300">
                    {isEn ? 'Daytime Volume' : 'صوت النهار'}
                  </label>
                  <span className="font-mono-tabular text-sky-400">
                    {rules.targetVolumePercent}%
                  </span>
                </div>
                <input
                  id="target-vol"
                  type="range"
                  min={40}
                  max={100}
                  step={5}
                  value={rules.targetVolumePercent}
                  onChange={(e) =>
                    onUpdateRules({
                      targetVolumePercent: Number(e.target.value),
                    })
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="night-vol" className="text-slate-300">
                    {isEn ? 'Night Quiet Volume' : 'صوت الليل الهادئ'}
                  </label>
                  <span className="font-mono-tabular text-sky-400">
                    {rules.nightVolumePercent}%
                  </span>
                </div>
                <input
                  id="night-vol"
                  type="range"
                  min={15}
                  max={60}
                  step={5}
                  value={rules.nightVolumePercent}
                  onChange={(e) =>
                    onUpdateRules({
                      nightVolumePercent: Number(e.target.value),
                    })
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="divide-y divide-slate-800/80">
            <label className="py-3.5 first:pt-0 flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-slate-200">
                  {isEn
                    ? 'Instant trigger on saved car Bluetooth'
                    : 'التشغيل الفوري فور اتصال بلوتوث السيارة'}
                </span>
                <span className="block text-xs text-slate-400">
                  {isEn
                    ? 'Plays Duaa immediately upon car Bluetooth connect without waiting for GPS speed.'
                    : 'يشغل الدعاء بمجرد اقتران بلوتوث سيارتك دون انتظار رصد سرعة GPS في الجيب أو الجراج.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rules.triggerOnBluetoothImmediately}
                onChange={(e) =>
                  onUpdateRules({
                    triggerOnBluetoothImmediately: e.target.checked,
                  })
                }
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-slate-200">
                  {isEn
                    ? 'Short riding Duaa for quick trips'
                    : 'دعاء الركوب المختصر للمشاوير السريعة'}
                </span>
                <span className="block text-xs text-slate-400">
                  {isEn
                    ? 'Plays the 37s riding Duaa instead of the full Travel Duaa.'
                    : 'تشغيل دعاء الركوب المختصر (37 ثانية) بدلاً من دعاء السفر الكامل.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rules.shortTripRidingOnly}
                onChange={(e) =>
                  onUpdateRules({ shortTripRidingOnly: e.target.checked })
                }
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-slate-200">
                  {isEn
                    ? 'Auto-continue with Morning / Evening Adhkar'
                    : 'تكميل التشغيل تلقائياً بأذكار الصباح والمساء'}
                </span>
                <span className="block text-xs text-slate-400">
                  {isEn
                    ? 'Automatically plays Morning (4–11 AM) or Evening (3–10 PM) Adhkar right after Travel Duaa.'
                    : 'يشغل أذكار الصباح (4–11 ص) أو المساء (3–10 م) بصوت الشيخ مشاري العفاسي فور انتهاء الدعاء.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rules.autoPlayMorningEveningAdhkar}
                onChange={(e) =>
                  onUpdateRules({
                    autoPlayMorningEveningAdhkar: e.target.checked,
                  })
                }
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-slate-200">
                  {isEn
                    ? 'Block playback during active calls'
                    : 'حجب التفعيل أثناء المكالمات'}
                </span>
                <span className="block text-xs text-slate-400">
                  {isEn
                    ? 'Enters silent hold immediately whenever a call is active.'
                    : 'الدخول في وضع الانتظار الصامت فور وجود مكالمة نشطة.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rules.autoDeferOnCall}
                onChange={(e) =>
                  onUpdateRules({ autoDeferOnCall: e.target.checked })
                }
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-slate-200">
                  {isEn
                    ? 'Respect cabin microphone speech'
                    : 'احترام النشاط الصوتي في الميكروفون'}
                </span>
                <span className="block text-xs text-slate-400">
                  {isEn
                    ? 'Delays playback if active conversation is heard.'
                    : 'تأجيل التشغيل إذا رصد الميكروفون محادثة داخل السيارة.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rules.respectMicActivity}
                onChange={(e) =>
                  onUpdateRules({ respectMicActivity: e.target.checked })
                }
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-slate-200">
                  {isEn
                    ? 'Require saved car Bluetooth'
                    : 'اشتراط بلوتوث إحدى سياراتي المسجلة'}
                </span>
                <span className="block text-xs text-slate-400">
                  {isEn
                    ? 'Prevents auto-play when riding Uber or another car.'
                    : 'منع التشغيل التلقائي عند الركوب مع الآخرين أو في أوبر.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rules.requireKnownCarBluetooth}
                onChange={(e) =>
                  onUpdateRules({ requireKnownCarBluetooth: e.target.checked })
                }
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-slate-200">
                  {isEn
                    ? 'Play Duaa once per trip'
                    : 'تشغيل دعاء السفر مرة واحدة لكل رحلة'}
                </span>
                <span className="block text-xs text-slate-400">
                  {isEn
                    ? 'Does not replay at traffic lights or brief stops.'
                    : 'عدم إعادة الدعاء عند الإشارات المرورية.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rules.playOncePerTrip}
                onChange={(e) =>
                  onUpdateRules({ playOncePerTrip: e.target.checked })
                }
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-slate-200">
                  {isEn
                    ? 'Wait if Quran / audio is playing'
                    : 'انتظار توقف القرآن / الصوتيات الشغالة'}
                </span>
                <span className="block text-xs text-slate-400">
                  {isEn
                    ? 'When off, background audio simply ducks temporarily during Duaa.'
                    : 'عند إيقاف هذا الخيار، يقوم النظام بخفض الصوت مؤقتاً فقط وقت الدعاء ثم إرجاعه.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rules.mediaConflictPolicy === 'wait'}
                onChange={(e) =>
                  onUpdateRules({
                    mediaConflictPolicy: e.target.checked ? 'wait' : 'duck',
                  })
                }
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-slate-200">
                  {isEn
                    ? 'Night quiet volume (12 AM – 5 AM)'
                    : 'صوت أهدى تلقائياً بالليل (12 ص - 5 ص)'}
                </span>
                <span className="block text-xs text-slate-400">
                  {isEn
                    ? 'Automatically softens volume late at night.'
                    : 'يخفض صوت الدعاء تلقائياً لئلا يزعج الركاب النائمين.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rules.nightQuietMode}
                onChange={(e) =>
                  onUpdateRules({ nightQuietMode: e.target.checked })
                }
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5">
                <span className="block text-sm font-medium text-slate-200">
                  {isEn
                    ? 'Append return-from-travel phrase'
                    : 'إضافة عبارة العودة (آيبون تائبون) في رحلة الرجوع'}
                </span>
                <span className="block text-xs text-slate-400">
                  {isEn
                    ? 'Recites the Sunnah return phrase when Return Trip is enabled.'
                    : 'تلاوة ذكر العودة عند تفعيل حالة الرجوع من السفر.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rules.enableReturnDuaa}
                onChange={(e) =>
                  onUpdateRules({ enableReturnDuaa: e.target.checked })
                }
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Native Mobile Implementation Table */}
      <div className="rounded-xl border border-slate-800 bg-[#121824] p-6 space-y-4">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-slate-50">
            {isEn
              ? 'Native Mobile Implementation (Android / iOS)'
              : 'تطبيق نفس المنطق على الموبايل (Android / iOS)'}
          </h3>
          <p className="text-sm text-slate-400">
            {isEn
              ? 'Every rule here is already implemented in the full Android project.'
              : 'كل قاعدة ضبطتها هنا مطبقة فعلياً داخل مشروع الأندرويد المتكامل.'}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table
            className={`w-full ${isEn ? 'text-left' : 'text-right'} border-collapse text-sm`}
          >
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-3 font-medium">
                  {isEn ? 'Feature / Signal' : 'الميزة / الإشارة'}
                </th>
                <th className="py-3 px-3 font-medium">Android API</th>
                <th className="py-3 px-3 font-medium">iOS / Shortcuts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {MOBILE_MAPPING.map((row) => (
                <tr
                  key={row.signalEn}
                  className="hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3.5 px-3 font-medium text-slate-200 whitespace-nowrap">
                    {isEn ? row.signalEn : row.signalAr}
                  </td>
                  <td
                    className="py-3.5 px-3 font-mono-tabular text-xs text-sky-300"
                    dir="ltr"
                  >
                    {row.android}
                  </td>
                  <td
                    className="py-3.5 px-3 font-mono-tabular text-xs text-slate-300"
                    dir="ltr"
                  >
                    {row.ios}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
