import { useState } from 'react';
import { Check, Eye, LayoutGrid, Maximize2, X } from 'lucide-react';
import { AppLanguage } from '../types/context';
import midnightCockpitImg from '../assets/images/ui_midnight_cockpit_1796669852162.jpg';
import emeraldSacredImg from '../assets/images/ui_emerald_sacred_1796669852756.jpg';
import glassMinimalImg from '../assets/images/ui_glass_minimal_1796669853074.jpg';
import automotiveHudImg from '../assets/images/ui_automotive_hud_1796669854095.jpg';

export interface UiDesignOption {
  id: number;
  image: string;
  titleAr: string;
  titleEn: string;
  tagAr: string;
  tagEn: string;
  summaryAr: string;
  summaryEn: string;
}

const UI_DESIGN_OPTIONS: UiDesignOption[] = [
  {
    id: 1,
    image: midnightCockpitImg,
    titleAr: 'تصميم 1 · قمرة القيادة الليلية',
    titleEn: 'Design 1 · Midnight Cockpit',
    tagAr: 'داكن احترافي + عداد دائري',
    tagEn: 'Dark Cockpit + Gauge Ring',
    summaryAr:
      'واجهة ليلية أنيقة بعداد سرعة دائري مضيء، ومشغل دعاء السفر بموجات صوتية، وشريط تنقل سفلي من 3 تبويبات.',
    summaryEn:
      'Sleek dark cockpit with glowing circular speed ring, waveform Duaa player card, and 3-tab bottom navigation.',
  },
  {
    id: 2,
    image: emeraldSacredImg,
    titleAr: 'تصميم 2 · الزمردي والذهبي الروحاني',
    titleEn: 'Design 2 · Emerald & Gold Serenity',
    tagAr: 'زمردي إسلامي + إطار ذهبي',
    tagEn: 'Emerald Serenity + Gold Accent',
    summaryAr:
      'أجواء روحانية بالزمردي العميق والذهبي الدافئ، مع بطاقة بارزة لدعاء السفر وإهداء الصدقة الجارية وبوابات الحماية.',
    summaryEn:
      'Refined deep emerald and warm gold theme featuring a framed Travel Duaa player, status cards, and Sadaqah dedication.',
  },
  {
    id: 3,
    image: glassMinimalImg,
    titleAr: 'تصميم 3 · البطاقات الزجاجية العصرية',
    titleEn: 'Design 3 · Glassmorphic Minimal',
    tagAr: 'زجاجي عصري + قياسات دقيقة',
    tagEn: 'Frosted Glass + Clean Telemetry',
    summaryAr:
      'بطاقات زجاجية شفافة بتباين عالٍ مع شريط قياس علوي (السرعة/البلوتوث/المكالمات) ومشغل صوت مركزي مضيء.',
    summaryEn:
      'Frosted glass cards with a 3-metric telemetry bar, luminous audio player, and floating minimalist bottom bar.',
  },
  {
    id: 4,
    image: automotiveHudImg,
    titleAr: 'تصميم 4 · شاشة السيارة الرياضية',
    titleEn: 'Design 4 · Automotive HUD',
    tagAr: 'أزرار كبيرة مريحة أثناء القيادة',
    tagEn: 'Large Tap Tiles for Driving',
    summaryAr:
      'تصميم مستوحى من أنظمة السيارات الذكية بمربعات تحكم كبيرة سهلة اللمس أثناء القيادة وبانر حالة علوي واضح.',
    summaryEn:
      'Car-display inspired dashboard with large tap-friendly tiles for driving convenience and a clear armed status banner.',
  },
];

interface UiDesignGalleryProps {
  lang: AppLanguage;
  onClose: () => void;
}

export function UiDesignGallery({ lang, onClose }: UiDesignGalleryProps) {
  const isEn = lang === 'en';
  const [selectedId, setSelectedId] = useState<number | null>(2);
  const [zoomedOption, setZoomedOption] = useState<UiDesignOption | null>(null);

  return (
    <section
      aria-label={isEn ? 'Proposed Android UI Designs' : 'مقترحات تصميم تطبيق الأندرويد'}
      className="rounded-xl border border-sky-500/40 bg-[#121824] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold">
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>
              {isEn
                ? '4 Proposed Android App UI Designs'
                : '4 مقترحات لتحديث شكل تطبيق الأندرويد'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-slate-50">
            {isEn
              ? 'Choose Your Preferred Look Before Updating the APK'
              : 'اختر التصميم الذي يعجبك لننفذه في تطبيق الموبايل'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {isEn
              ? 'Tap any mockup to inspect it full-screen, then reply with its number (1, 2, 3, or 4). In the update we will also fix the top bar clipping and full-width card alignment.'
              : 'اضغط على أي صورة لتكبيرها ومشاهدتها بوضوح، ثم اكتب لي رقم التصميم (1 أو 2 أو 3 أو 4) لتطبيقه مع إصلاح تداخل الشريط العلوي وتساوي عرض البطاقات.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          {isEn ? 'Hide Gallery' : 'إخفاء المعرض'}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {UI_DESIGN_OPTIONS.map((opt) => {
          const isSelected = selectedId === opt.id;
          return (
            <div
              key={opt.id}
              className={`rounded-xl border transition-colors flex flex-col overflow-hidden ${
                isSelected
                  ? 'border-sky-400 bg-sky-500/10'
                  : 'border-slate-800 bg-[#0B0F17] hover:border-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => setZoomedOption(opt)}
                className="relative group block w-full aspect-[9/16] bg-slate-950 overflow-hidden cursor-pointer"
              >
                <img
                  src={opt.image}
                  alt={isEn ? opt.titleEn : opt.titleAr}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/40 to-transparent p-3 flex items-center justify-between text-xs text-slate-100">
                  <span className="font-semibold">
                    {isEn ? `Option ${opt.id}` : `تصميم ${opt.id}`}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-sky-300">
                    <Maximize2 className="w-3.5 h-3.5" />
                    {isEn ? 'Zoom' : 'تكبير'}
                  </span>
                </div>
              </button>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-sky-400">
                    {isEn ? opt.tagEn : opt.tagAr}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    {isEn ? opt.titleEn : opt.titleAr}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {isEn ? opt.summaryEn : opt.summaryAr}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setSelectedId(opt.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-600'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    {isSelected
                      ? isEn
                        ? `Selected (#${opt.id})`
                        : `تم اختياره (#${opt.id})`
                      : isEn
                        ? `Pick Design ${opt.id}`
                        : `تحديد تصميم ${opt.id}`}
                  </button>

                  <button
                    type="button"
                    onClick={() => setZoomedOption(opt)}
                    aria-label={isEn ? 'Preview large' : 'عرض بحجم كبير'}
                    className="p-2 text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedId !== null && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            {isEn
              ? `You highlighted Design #${selectedId}. Send "${selectedId}" in chat so I build it into the Android app!`
              : `لقد حددت تصميم رقم ${selectedId}. اكتب لي "${selectedId}" في المحادثة وسأبدأ في تنفيذه داخل تطبيق الأندرويد فوراً!`}
          </span>
        </div>
      )}

      {zoomedOption && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? zoomedOption.titleEn : zoomedOption.titleAr}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomedOption(null)}
        >
          <div
            className="max-w-md w-full rounded-xl border border-slate-700 bg-[#121824] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  {isEn ? zoomedOption.titleEn : zoomedOption.titleAr}
                </h3>
                <p className="text-[11px] text-sky-400">
                  {isEn ? zoomedOption.tagEn : zoomedOption.tagAr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedOption(null)}
                className="p-1.5 text-slate-400 hover:text-slate-100 bg-slate-900 rounded-lg border border-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 flex justify-center max-h-[70vh] overflow-auto">
              <img
                src={zoomedOption.image}
                alt={isEn ? zoomedOption.titleEn : zoomedOption.titleAr}
                referrerPolicy="no-referrer"
                className="w-full max-w-sm object-contain"
              />
            </div>

            <div className="p-4 border-t border-slate-800 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-300 leading-relaxed flex-1">
                {isEn ? zoomedOption.summaryEn : zoomedOption.summaryAr}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(zoomedOption.id);
                  setZoomedOption(null);
                }}
                className="px-3.5 py-2 text-xs font-medium bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isEn ? `Pick #${zoomedOption.id}` : `اختيار رقم ${zoomedOption.id}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
