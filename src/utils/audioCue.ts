export const DUAA_SAFAR_TITLE = 'دعاء السفر';
export const DEFAULT_DUAA_RECITER = 'بصوت الشيخ ياسر الدوسري';
export const DEFAULT_DUAA_MEDIA_URL =
  '/assets/aistudio/__________________________________________________________aae578b2.mp4';

export const DUAA_SAFAR_TEXT =
  'سُبحانَ الذي سخَّرَ لنا هذا وما كُنّا له مُقرِنين، وإنّا إلى ربِّنا لَمُنقَلِبون. اللهم إنّا نسألُك في سَفَرِنا هذا البِرَّ والتَّقوى، ومِنَ العَمَلِ ما ترضى، اللهم هوِّن علينا سفرَنا هذا واطوِ عنّا بُعدَه، اللهم أنتَ الصاحبُ في السفر والخليفةُ في الأهل، اللهم إنّي أعوذُ بك مِن وَعثاءِ السفر، وكآبةِ المنظر، وسوءِ المُنقلَبِ في المالِ والأهل.';

export const DUAA_RETURN_APPEND_TEXT =
  'آيِبُونَ، تَائِبُونَ، عَابِدُونَ، لِرَبِّنَا حَامِدُونَ.';

let activeMediaEl: HTMLAudioElement | null = null;

export function stopDuaaPlayback(): void {
  if (activeMediaEl) {
    activeMediaEl.pause();
    activeMediaEl.currentTime = 0;
    activeMediaEl.ontimeupdate = null;
    activeMediaEl.onended = null;
    activeMediaEl.onerror = null;
    activeMediaEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}

export interface PlayDuaaOptions {
  customAudioUrl?: string | null;
  volumePercent?: number;
  isReturnTrip?: boolean;
  onStart?: () => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export function playDuaaSafar({
  customAudioUrl,
  volumePercent = 80,
  isReturnTrip = false,
  onStart,
  onProgress,
  onEnd,
  onError,
}: PlayDuaaOptions): void {
  stopDuaaPlayback();

  const normalizedVol = Math.max(0.1, Math.min(1, volumePercent / 100));
  const mediaSrc = customAudioUrl || DEFAULT_DUAA_MEDIA_URL;

  try {
    const media = new Audio(mediaSrc);
    media.volume = normalizedVol;
    activeMediaEl = media;

    media.ontimeupdate = () => {
      if (activeMediaEl === media) {
        onProgress?.(media.currentTime || 0, media.duration || 0);
      }
    };

    media.onloadedmetadata = () => {
      if (activeMediaEl === media) {
        onProgress?.(media.currentTime || 0, media.duration || 0);
      }
    };

    media.onended = () => {
      if (activeMediaEl === media) {
        activeMediaEl = null;
      }
      if (isReturnTrip) {
        speakReturnClause(normalizedVol, onEnd);
      } else {
        onEnd?.();
      }
    };

    media.onerror = () => {
      if (activeMediaEl === media) {
        activeMediaEl = null;
      }
      onError?.('تعذر تحميل الصوت، تم التحويل للنطق المدمج.');
      speakDuaaFallback(normalizedVol, isReturnTrip, onStart, onEnd, onError);
    };

    onStart?.();
    media.play().catch(() => {
      if (activeMediaEl === media) {
        activeMediaEl = null;
      }
      onError?.(
        'المتصفح منع التشغيل التلقائي قبل أول ضغطة؛ اضغط "سماع الدعاء الآن" لبدء الصوت.',
      );
      onEnd?.();
    });
  } catch {
    speakDuaaFallback(normalizedVol, isReturnTrip, onStart, onEnd, onError);
  }
}

function speakReturnClause(volume: number, onDone?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone?.();
    return;
  }
  try {
    const u = new SpeechSynthesisUtterance(DUAA_RETURN_APPEND_TEXT);
    u.lang = 'ar-SA';
    u.rate = 0.88;
    u.volume = volume;
    u.onend = () => onDone?.();
    u.onerror = () => onDone?.();
    window.speechSynthesis.speak(u);
  } catch {
    onDone?.();
  }
}

function speakDuaaFallback(
  volume: number,
  isReturnTrip: boolean,
  onStart?: () => void,
  onEnd?: () => void,
  onError?: (message: string) => void,
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const fullText = isReturnTrip
      ? `${DUAA_SAFAR_TEXT} ${DUAA_RETURN_APPEND_TEXT}`
      : DUAA_SAFAR_TEXT;
    const utterance = new SpeechSynthesisUtterance(fullText);
    utterance.lang = 'ar-SA';
    utterance.rate = 0.88;
    utterance.volume = volume;
    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => {
      onError?.('تعذر تشغيل الصوت.');
      onEnd?.();
    };
    onStart?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
  }
}
