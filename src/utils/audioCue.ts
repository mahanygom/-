import { ActiveAudioTrack } from '../types/context';

export const DUAA_SAFAR_TITLE = 'دعاء السفر';
export const DEFAULT_DUAA_RECITER = 'بصوت الشيخ مشاري راشد العفاسي';
export const DEFAULT_DUAA_MEDIA_URL = '/audio/duaa_safar.mp3';

export const AUDIO_TRACK_URLS: Record<Exclude<ActiveAudioTrack, 'custom'>, string> = {
  duaa_safar: '/audio/duaa_safar.mp3',
  duaa_riding: '/audio/duaa_riding.mp3',
  duaa_return: '/audio/duaa_return.mp3',
  adkar_sabah: '/audio/adkar_sabah.mp3',
  adkar_masaa: '/audio/adkar_masaa.mp3',
};

export const DUAA_SAFAR_TEXT =
  'سُبحانَ الذي سخَّرَ لنا هذا وما كُنّا له مُقرِنين، وإنّا إلى ربِّنا لَمُنقَلِبون. اللهم إنّا نسألُك في سَفَرِنا هذا البِرَّ والتَّقوى، ومِنَ العَمَلِ ما ترضى، اللهم هوِّن علينا سفرَنا هذا واطوِ عنّا بُعدَه، اللهم أنتَ الصاحبُ في السفر والخليفةُ في الأهل، اللهم إنّي أعوذُ بك مِن وَعثاءِ السفر، وكآبةِ المنظر، وسوءِ المُنقلَبِ في المالِ والأهل.';

export const DUAA_RETURN_APPEND_TEXT =
  'آيِبُونَ، تَائِبُونَ، عَابِدُونَ، لِرَبِّنَا حَامِدُونَ.';

let activeMediaEl: HTMLAudioElement | null = null;
let activeSessionId = 0;

export function stopDuaaPlayback(): void {
  activeSessionId += 1;
  if (activeMediaEl) {
    activeMediaEl.pause();
    activeMediaEl.currentTime = 0;
    activeMediaEl.ontimeupdate = null;
    activeMediaEl.onloadedmetadata = null;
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
  shortRidingOnly?: boolean;
  autoContinueAdhkar?: boolean;
  trackOverride?: Exclude<ActiveAudioTrack, 'custom'>;
  onTrackChange?: (track: ActiveAudioTrack) => void;
  onStart?: () => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export function playDuaaSafar({
  customAudioUrl,
  volumePercent = 80,
  isReturnTrip = false,
  shortRidingOnly = false,
  autoContinueAdhkar = false,
  trackOverride,
  onTrackChange,
  onStart,
  onProgress,
  onEnd,
  onError,
}: PlayDuaaOptions): void {
  stopDuaaPlayback();
  const sessionId = activeSessionId;
  const normalizedVol = Math.max(0.1, Math.min(1, volumePercent / 100));

  const queue: { track: ActiveAudioTrack; src: string }[] = [];
  if (trackOverride) {
    queue.push({ track: trackOverride, src: AUDIO_TRACK_URLS[trackOverride] });
  } else if (customAudioUrl) {
    queue.push({ track: 'custom', src: customAudioUrl });
  } else {
    const primary: Exclude<ActiveAudioTrack, 'custom'> = shortRidingOnly
      ? 'duaa_riding'
      : 'duaa_safar';
    queue.push({ track: primary, src: AUDIO_TRACK_URLS[primary] });

    if (isReturnTrip) {
      queue.push({ track: 'duaa_return', src: AUDIO_TRACK_URLS.duaa_return });
    }
    if (autoContinueAdhkar) {
      const hour = new Date().getHours();
      if (hour >= 4 && hour <= 11) {
        queue.push({ track: 'adkar_sabah', src: AUDIO_TRACK_URLS.adkar_sabah });
      } else if (hour >= 15 && hour <= 22) {
        queue.push({ track: 'adkar_masaa', src: AUDIO_TRACK_URLS.adkar_masaa });
      }
    }
  }

  onStart?.();
  playQueueItem(queue, 0, sessionId, normalizedVol, {
    onTrackChange,
    onProgress,
    onEnd,
    onError,
  });
}

function playQueueItem(
  queue: { track: ActiveAudioTrack; src: string }[],
  index: number,
  sessionId: number,
  normalizedVol: number,
  callbacks: Pick<
    PlayDuaaOptions,
    'onTrackChange' | 'onProgress' | 'onEnd' | 'onError'
  >,
): void {
  if (sessionId !== activeSessionId || index >= queue.length) {
    if (sessionId === activeSessionId) {
      activeMediaEl = null;
      callbacks.onEnd?.();
    }
    return;
  }

  const item = queue[index];
  callbacks.onTrackChange?.(item.track);

  try {
    const media = new Audio(item.src);
    media.volume = normalizedVol;
    activeMediaEl = media;

    media.ontimeupdate = () => {
      if (activeMediaEl === media && sessionId === activeSessionId) {
        callbacks.onProgress?.(media.currentTime || 0, media.duration || 0);
      }
    };

    media.onloadedmetadata = () => {
      if (activeMediaEl === media && sessionId === activeSessionId) {
        callbacks.onProgress?.(media.currentTime || 0, media.duration || 0);
      }
    };

    media.onended = () => {
      if (sessionId !== activeSessionId) return;
      playQueueItem(queue, index + 1, sessionId, normalizedVol, callbacks);
    };

    media.onerror = () => {
      if (sessionId !== activeSessionId) return;
      if (index + 1 < queue.length) {
        playQueueItem(queue, index + 1, sessionId, normalizedVol, callbacks);
      } else {
        callbacks.onError?.('تعذر تشغيل الصوت، تم التحويل للنطق المدمج.');
        speakDuaaFallback(normalizedVol, false, undefined, callbacks.onEnd, callbacks.onError);
      }
    };

    media.play().catch(() => {
      if (sessionId !== activeSessionId) return;
      activeMediaEl = null;
      callbacks.onError?.(
        'المتصفح منع التشغيل التلقائي قبل أول ضغطة؛ اضغط زر التشغيل لبدء الصوت.',
      );
      callbacks.onEnd?.();
    });
  } catch {
    speakDuaaFallback(normalizedVol, false, undefined, callbacks.onEnd, callbacks.onError);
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
