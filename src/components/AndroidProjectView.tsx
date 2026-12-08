import { useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderOpen } from 'lucide-react';
import {
  ANDROID_PROJECT_FILES,
  buildAndDownloadAndroidZip,
} from '../android/androidProjectFiles';
import { AppLanguage } from '../types/context';

interface AndroidProjectViewProps {
  lang: AppLanguage;
}

export function AndroidProjectView({ lang }: AndroidProjectViewProps) {
  const isEn = lang === 'en';
  const [selectedPath, setSelectedPath] = useState<string>(
    ANDROID_PROJECT_FILES[0].path,
  );
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedFile =
    ANDROID_PROJECT_FILES.find((f) => f.path === selectedPath) ??
    ANDROID_PROJECT_FILES[0];

  const handleDownloadZip = async () => {
    setDownloadError(null);
    setDownloading(true);
    try {
      await buildAndDownloadAndroidZip();
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to package the Android project ZIP.'
            : 'حدث خطأ أثناء تجهيز ملف المشروع المضغوط.',
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const steps = isEn
    ? [
        {
          step: '01',
          title: 'Download or Push Directly',
          desc: 'Push directly via AI Studio’s GitHub button or download the .zip package.',
        },
        {
          step: '02',
          title: 'GitHub Actions Build',
          desc: 'Open the Actions tab in your GitHub repository — the APK builds automatically.',
        },
        {
          step: '03',
          title: 'Install Duaa-AlSafar-Smart.apk',
          desc: 'Download Duaa-AlSafar-Smart-APK from Artifacts, unzip, and install on your phone.',
        },
        {
          step: '04',
          title: 'Select Your Cars',
          desc: 'Grant permissions, pick your car Bluetooth devices, and start background monitor.',
        },
      ]
    : [
        {
          step: '01',
          title: 'رفع مباشر أو تحميل',
          desc: 'ارفع مباشرة بزر GitHub في AI Studio أو حمّل ملف الـ .zip.',
        },
        {
          step: '02',
          title: 'البناء التلقائي على GitHub',
          desc: 'من تبويب Actions في مستودعك يبدأ بناء ملف الأندرويد تلقائياً.',
        },
        {
          step: '03',
          title: 'تثبيت Duaa-AlSafar-Smart.apk',
          desc: 'حمّل Duaa-AlSafar-Smart-APK من قسم Artifacts وفك ضغطه لتثبيته على هاتفك.',
        },
        {
          step: '04',
          title: 'اختيار سياراتك',
          desc: 'امنح الأذونات وحدد أجهزة بلوتوث سياراتك وشغّل المراقب بالخلفية.',
        },
      ];

  return (
    <section className="space-y-8">
      {/* Header & Download CTA */}
      <div className="rounded-xl border border-slate-800 bg-[#121824] p-6 flex flex-wrap items-center justify-between gap-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-50 [text-wrap:balance]">
            {isEn
              ? 'Complete Android Project with Cloud GitHub APK Build'
              : 'مشروع أندرويد متكامل مع بناء APK تلقائي على GitHub'}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            {isEn
              ? 'Includes background service with instant car Bluetooth trigger & watch/earbuds isolation, unified offline audio by Sheikh Mishary Rashid Alafasy (Travel Duaa, Short Riding Duaa, Return phrase, Morning & Evening Adhkar), Electronic Tasbeeh, Dhikr counter, Home Screen Widget, Quick Settings Tile, Samsung battery exemption helper, bilingual UI (AR/EN), and GitHub Actions workflow.'
              : 'يشمل المشروع الخدمة الخلفية بالتشغيل الفوري فور اتصال بلوتوث السيارة وعزل الساعة/السماعة، صوتيات أوفلاين موحدة للشيخ مشاري راشد العفاسي (دعاء السفر، دعاء الركوب، ذكر العودة، وأذكار الصباح والمساء)، السبحة الإلكترونية، عداد الرحلات، ويدجت الشاشة الرئيسية، زر الإعدادات السريعة، استثناء بطارية سامسونج، واجهة عربي/إنجليزي، وملف البناء التلقائي على GitHub Actions.'}
          </p>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {downloading
              ? isEn
                ? 'Packaging Project...'
                : 'جاري تجهيز المشروع...'
              : isEn
                ? 'Download Android Project (.zip)'
                : 'تحميل مشروع أندرويد كامل (.zip)'}
          </button>
          <span className="text-xs text-slate-400">
            {isEn
              ? 'Includes GitHub Actions + 5 Mishary Alafasy MP3s + Widget + Logo'
              : 'يشمل GitHub Actions + 5 ملفات صوتية لمشاري العفاسي + الويدجت + الشعار'}
          </span>
        </div>
      </div>

      {downloadError && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {downloadError}
        </div>
      )}

      {/* 4 Build Steps */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((item) => (
          <div
            key={item.step}
            className="rounded-xl border border-slate-800 bg-[#121824] p-4 space-y-1.5"
          >
            <div className="font-mono-tabular text-xs font-semibold text-sky-400">
              {item.step}
            </div>
            <h3 className="text-sm font-semibold text-slate-100">
              {item.title}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* File Explorer + Code Preview */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#121824] p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 px-1">
            <FolderOpen className="w-4 h-4 text-sky-400 shrink-0" />
            <span>
              {isEn
                ? `Project Files (${ANDROID_PROJECT_FILES.length} + audio & logo)`
                : `ملفات المشروع (${ANDROID_PROJECT_FILES.length} + الصوت والشعار)`}
            </span>
          </div>

          <div className="divide-y divide-slate-800/70 max-h-[460px] overflow-y-auto">
            {ANDROID_PROJECT_FILES.map((file) => {
              const active = file.path === selectedFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full ${isEn ? 'text-left' : 'text-right'} py-2.5 px-2.5 text-xs transition-colors flex items-center gap-2 cursor-pointer ${
                    active
                      ? 'bg-sky-500/10 text-sky-300 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800/40'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span className="truncate">{file.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#121824] overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-slate-800">
            <span
              dir="ltr"
              className="font-mono-tabular text-xs text-slate-300 truncate"
            >
              {selectedFile.path}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  {isEn ? 'Copied' : 'تم النسخ'}
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  {isEn ? 'Copy Code' : 'نسخ الكود'}
                </>
              )}
            </button>
          </div>
          <pre
            dir="ltr"
            className="p-4 text-xs leading-relaxed text-slate-200 font-mono-tabular overflow-x-auto max-h-[460px] overflow-y-auto"
          >
            <code>{selectedFile.content}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
