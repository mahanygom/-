import { AppLanguage, EngineEvaluation, Signals } from '../types/context';
import {
  Bluetooth,
  CheckCircle2,
  Gauge,
  Mic,
  PauseCircle,
  PhoneCall,
  ShieldAlert,
} from 'lucide-react';

interface DecisionDiagramProps {
  signals: Signals;
  evaluation: EngineEvaluation;
  lang: AppLanguage;
}

export function DecisionDiagram({
  signals,
  evaluation,
  lang,
}: DecisionDiagramProps) {
  const isEn = lang === 'en';

  const stepClasses = (status: 'pass' | 'block' | 'wait') => {
    if (status === 'pass') {
      return 'border-emerald-500/40 bg-emerald-500/5 text-emerald-300';
    }
    if (status === 'block') {
      return 'border-rose-500/50 bg-rose-500/10 text-rose-300';
    }
    return 'border-amber-500/40 bg-amber-500/5 text-amber-300';
  };

  const outcomeTone = () => {
    switch (evaluation.state) {
      case 'ACTIVE_DRIVING':
        return 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200';
      case 'CALL_DEFERRED':
        return 'border-rose-500/50 bg-rose-500/10 text-rose-200';
      case 'STANDBY':
        return 'border-amber-500/50 bg-amber-500/10 text-amber-200';
      case 'PASSENGER_PAUSED':
        return 'border-slate-600 bg-slate-800/60 text-slate-300';
      default:
        return 'border-slate-700 bg-slate-900 text-slate-300';
    }
  };

  const bluetoothLabel =
    signals.bluetooth === 'my_car'
      ? isEn
        ? 'My Car'
        : 'سيارتي'
      : signals.bluetooth === 'family_car'
        ? isEn
          ? 'Family Car'
          : 'سيارة العائلة'
        : signals.bluetooth === 'other_car'
          ? isEn
            ? 'Other Car'
            : 'سيارة أخرى'
          : isEn
            ? 'Disconnected'
            : 'غير متصل';

  return (
    <section className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-50 [text-wrap:balance]">
          {isEn
            ? 'Decision Flow & False-Trigger Prevention'
            : 'مسار اتخاذ القرار ومنع التشغيل الخاطئ'}
        </h2>
        <p className="text-sm leading-relaxed text-slate-400">
          {isEn
            ? 'Instead of triggering on Bluetooth connection alone, signals pass through five sequential safety gates so calls are never interrupted and walking past your car never triggers audio.'
            : 'بدلاً من تشغيل وضع القيادة بمجرد اتصال البلوتوث، تمر الإشارات عبر خمس بوابات أمان متسلسلة تضمن عدم مقاطعة مكالماتك أو التشغيل وأنت تسير بجانب السيارة.'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Column 1: Incoming Signals */}
        <div className="lg:col-span-3 rounded-xl border border-slate-800 bg-[#121824] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-200">
            {isEn ? '1. Incoming Signals' : '1. الإشارات الواردة'}
          </h3>
          <div className="divide-y divide-slate-800/80 text-sm">
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-slate-300">
                <Bluetooth className="w-4 h-4 text-sky-400 shrink-0" />
                {isEn ? 'Bluetooth' : 'البلوتوث'}
              </span>
              <span className="font-mono-tabular text-xs text-slate-200">
                {bluetoothLabel}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-slate-300">
                <Gauge className="w-4 h-4 text-sky-400 shrink-0" />
                {isEn ? 'Current Speed' : 'السرعة الحالية'}
              </span>
              <span className="font-mono-tabular text-xs text-slate-200">
                {signals.speedKmh} {isEn ? 'km/h' : 'كم/س'}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-slate-300">
                <PhoneCall className="w-4 h-4 text-sky-400 shrink-0" />
                {isEn ? 'Call Status' : 'حالة المكالمة'}
              </span>
              <span className="text-xs text-slate-200">
                {signals.onCall
                  ? isEn
                    ? 'On Call'
                    : 'في مكالمة'
                  : isEn
                    ? 'None'
                    : 'لا يوجد'}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-slate-300">
                <Mic className="w-4 h-4 text-sky-400 shrink-0" />
                {isEn ? 'Voice Activity' : 'النشاط الصوتي'}
              </span>
              <span className="text-xs text-slate-200">
                {signals.voiceActivity
                  ? isEn
                    ? 'Active Speech'
                    : 'كلام نشط'
                  : isEn
                    ? 'Quiet'
                    : 'هدوء'}
              </span>
            </div>
          </div>
        </div>

        {/* Column 2: 5 Safety Gates */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#121824] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-200">
            {isEn ? '2. Sequential Safety Gates' : '2. بوابات الأمان المتسلسلة'}
          </h3>
          <div className="space-y-3">
            {evaluation.gates.map((gate, index) => (
              <div
                key={gate.id}
                className={`rounded-lg border p-3.5 transition-colors duration-200 ${stepClasses(gate.status)}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold">
                    0{index + 1}. {gate.label}
                  </span>
                  <span className="text-xs font-medium flex items-center gap-1.5 whitespace-nowrap">
                    {gate.status === 'pass' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isEn ? 'Allowed' : 'مسموح'}
                      </>
                    ) : gate.status === 'block' ? (
                      <>
                        <ShieldAlert className="w-3.5 h-3.5" />
                        {isEn ? 'Blocked' : 'حجب'}
                      </>
                    ) : (
                      <>
                        <PauseCircle className="w-3.5 h-3.5" />
                        {isEn ? 'Waiting' : 'انتظار'}
                      </>
                    )}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-300/90 leading-relaxed">
                  {gate.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Column 3: Final Engine State */}
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#121824] p-5 space-y-5">
          <h3 className="text-sm font-semibold text-slate-200">
            {isEn ? '3. Final Engine Decision' : '3. القرار النهائي الحالي'}
          </h3>

          <div className={`rounded-lg border p-4 space-y-2 ${outcomeTone()}`}>
            <div className="text-base font-semibold">{evaluation.headline}</div>
            <p className="text-xs leading-relaxed opacity-90">
              {evaluation.reason}
            </p>
          </div>

          <div className="divide-y divide-slate-800/80 text-xs">
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-400">
                {isEn ? 'Audio / Duaa Output' : 'إخراج الصوت / المساعد'}
              </span>
              <span className="font-medium text-slate-200">
                {evaluation.audioAllowed
                  ? isEn
                    ? 'Allowed'
                    : 'مسموح'
                  : isEn
                    ? 'Blocked'
                    : 'محجوب تماماً'}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-400">
                {isEn ? 'Background Readiness' : 'تجهيز الواجهة بالخلفية'}
              </span>
              <span className="font-medium text-slate-200">
                {evaluation.uiReady
                  ? isEn
                    ? 'Silently Ready'
                    : 'جاهز بصمت'
                  : isEn
                    ? 'Idle'
                    : 'خامل'}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-400">
                {isEn ? 'Confirmation Progress' : 'تقدم التأكيد'}
              </span>
              <span className="font-mono-tabular font-medium text-slate-200">
                {evaluation.progressPercent}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
