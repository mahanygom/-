import { useCallback, useEffect, useRef, useState } from 'react';

interface RealSensorsOptions {
  onVoiceActivityChange: (active: boolean) => void;
  onSpeedChange: (speedKmh: number) => void;
  onChargingChange: (charging: boolean) => void;
}

export function useRealSensors({
  onVoiceActivityChange,
  onSpeedChange,
  onChargingChange,
}: RealSensorsOptions) {
  const [micEnabled, setMicEnabled] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);

  const [batterySupported, setBatterySupported] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastVoiceActiveRef = useRef<boolean>(false);
  const voiceHoldUntilRef = useRef<number>(0);
  const lastGpsSampleRef = useRef<{
    lat: number;
    lon: number;
    ts: number;
  } | null>(null);

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
    setMicEnabled(false);
    if (lastVoiceActiveRef.current) {
      lastVoiceActiveRef.current = false;
      onVoiceActivityChange(false);
    }
  }, [onVoiceActivityChange]);

  const toggleMic = useCallback(async () => {
    if (micEnabled) {
      stopMic();
      return;
    }
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('المتصفح لا يدعم الوصول للميكروفون.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      const data = new Uint8Array(analyser.fftSize);
      setMicEnabled(true);

      const sample = () => {
        if (!streamRef.current) return;
        analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        const levelPct = Math.min(100, Math.round(rms * 380));
        setMicLevel(levelPct);

        const now = performance.now();
        if (levelPct >= 14) {
          voiceHoldUntilRef.current = now + 1400;
        }
        const active = now < voiceHoldUntilRef.current;
        if (active !== lastVoiceActiveRef.current) {
          lastVoiceActiveRef.current = active;
          onVoiceActivityChange(active);
        }

        rafRef.current = requestAnimationFrame(sample);
      };
      rafRef.current = requestAnimationFrame(sample);
    } catch {
      setMicError('تم رفض إذن الميكروفون أو لا يوجد ميكروفون متصل.');
      stopMic();
    }
  }, [micEnabled, onVoiceActivityChange, stopMic]);

  const stopGps = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    lastGpsSampleRef.current = null;
    setGpsEnabled(false);
    setGpsAccuracy(null);
  }, []);

  const toggleGps = useCallback(() => {
    if (gpsEnabled) {
      stopGps();
      return;
    }
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('المتصفح لا يدعم قراءة الموقع والسرعة.');
      return;
    }
    setGpsEnabled(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsAccuracy(Math.round(pos.coords.accuracy));
        const speedMps = pos.coords.speed;
        const nowTs = pos.timestamp || Date.now();
        if (typeof speedMps === 'number' && !Number.isNaN(speedMps)) {
          const kmh = Math.round(speedMps * 3.6);
          onSpeedChange(kmh < 2 ? 0 : Math.min(220, kmh));
        } else {
          const prev = lastGpsSampleRef.current;
          if (prev) {
            const dtSec = (nowTs - prev.ts) / 1000;
            if (dtSec >= 0.8 && dtSec <= 15 && pos.coords.accuracy <= 45) {
              const distM = haversineMeters(
                prev.lat,
                prev.lon,
                pos.coords.latitude,
                pos.coords.longitude,
              );
              const kmh = distM >= 2.5 ? Math.round((distM / dtSec) * 3.6) : 0;
              onSpeedChange(kmh < 2 ? 0 : Math.min(220, kmh));
            }
          }
        }
        lastGpsSampleRef.current = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          ts: nowTs,
        };
      },
      () => {
        setGpsError('تعذر قراءة الموقع (تأكد من تفعيل إذن الموقع).');
        stopGps();
      },
      {
        enableHighAccuracy: true,
        maximumAge: 1000,
      },
    );
  }, [gpsEnabled, onSpeedChange, stopGps]);

  useEffect(() => {
    let batteryRef: {
      charging: boolean;
      addEventListener: (ev: string, fn: () => void) => void;
      removeEventListener: (ev: string, fn: () => void) => void;
    } | null = null;

    const handleCharging = () => {
      if (batteryRef) {
        onChargingChange(batteryRef.charging);
      }
    };

    const navWithBattery = navigator as Navigator & {
      getBattery?: () => Promise<typeof batteryRef>;
    };

    if (navWithBattery.getBattery) {
      navWithBattery
        .getBattery()
        .then((bat) => {
          if (!bat) return;
          batteryRef = bat;
          setBatterySupported(true);
          onChargingChange(bat.charging);
          bat.addEventListener('chargingchange', handleCharging);
        })
        .catch(() => {});
    }

    return () => {
      if (batteryRef) {
        batteryRef.removeEventListener('chargingchange', handleCharging);
      }
      stopMic();
      stopGps();
    };
  }, [onChargingChange, stopGps, stopMic]);

  return {
    micEnabled,
    micLevel,
    micError,
    toggleMic,
    gpsEnabled,
    gpsError,
    gpsAccuracy,
    toggleGps,
    batterySupported,
  };
}

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
