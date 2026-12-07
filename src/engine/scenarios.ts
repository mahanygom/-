import { AppLanguage, ScenarioPreset } from '../types/context';

export const SCENARIO_PRESETS_AR: ScenarioPreset[] = [
  {
    id: 'walk-past-on-call',
    title: 'تعدي جنب العربية وأنت في مكالمة',
    summary: 'تتكلم في التليفون وتمشي بجوار السيارة فيلقط البلوتوث ثواني ثم تبتعد.',
    expectedOutcome: 'يبقى صامتاً تماماً ولا يقطع المكالمة ولا يشغل دعاء السفر.',
    steps: [
      {
        delayMs: 0,
        label: 'مكالمة شغالة وأنت تمشي بسرعة 4 كم/س',
        patch: {
          bluetooth: 'disconnected',
          speedKmh: 4,
          onCall: true,
          voiceActivity: true,
          charging: false,
          userOverride: 'none',
        },
      },
      {
        delayMs: 1800,
        label: 'الهاتف يلتقط بلوتوث السيارة أثناء مرورك بجانبها',
        patch: {
          bluetooth: 'my_car',
          speedKmh: 4,
        },
      },
      {
        delayMs: 3600,
        label: 'تبتعد عن السيارة وينفصل البلوتوث',
        patch: {
          bluetooth: 'disconnected',
          speedKmh: 4,
        },
      },
    ],
  },
  {
    id: 'enter-on-call-then-drive',
    title: 'ركبت أثناء مكالمة ثم قفلتها واتحركت',
    summary: 'تدخل السيارة وأنت في مكالمة، تتحرك، ثم تنهي المكالمة بعد قليل.',
    expectedOutcome: 'يحترم المكالمة أثناء القيادة، وبعد إغلاقها بـ 4 ثوانٍ يشغّل دعاء السفر بهدوء.',
    steps: [
      {
        delayMs: 0,
        label: 'دخول السيارة وأنت تتحدث في مكالمة',
        patch: {
          bluetooth: 'my_car',
          speedKmh: 0,
          onCall: true,
          voiceActivity: true,
          charging: true,
          userOverride: 'none',
        },
      },
      {
        delayMs: 2000,
        label: 'بدء التحرك بالسيارة بسرعة 38 كم/س أثناء المكالمة',
        patch: {
          speedKmh: 38,
        },
      },
      {
        delayMs: 4200,
        label: 'انتهاء المكالمة مع استمرار القيادة',
        patch: {
          onCall: false,
          voiceActivity: false,
        },
      },
    ],
  },
  {
    id: 'passenger-other-car',
    title: 'ركبت أوبر أو سيارة صديق',
    summary: 'تتحرك بسرعة 55 كم/س داخل سيارة غير مسجلة كسيارتك.',
    expectedOutcome: 'يمتنع عن تشغيل دعاء السفر تلقائياً حتى لا يزعجك كراكب.',
    steps: [
      {
        delayMs: 0,
        label: 'ركوب سيارة أخرى (أوبر) والانطلاق بسرعة 25 كم/س',
        patch: {
          bluetooth: 'other_car',
          speedKmh: 25,
          onCall: false,
          voiceActivity: false,
          charging: false,
          userOverride: 'none',
        },
      },
      {
        delayMs: 2000,
        label: 'الوصول لسرعة 55 كم/س على الطريق',
        patch: {
          speedKmh: 55,
        },
      },
    ],
  },
  {
    id: 'normal-entry-drive',
    title: 'دخول طبيعي وبدء القيادة',
    summary: 'تركب السيارة، يتصل البلوتوث، ثم تنطلق في الطريق.',
    expectedOutcome: 'استعداد صامت عند الوقوف، ثم تشغيل دعاء السفر تلقائياً بعد ثبات الحركة.',
    steps: [
      {
        delayMs: 0,
        label: 'تشغيل السيارة واتصال البلوتوث (وقوف)',
        patch: {
          bluetooth: 'my_car',
          speedKmh: 0,
          onCall: false,
          voiceActivity: false,
          charging: true,
          userOverride: 'none',
        },
      },
      {
        delayMs: 2200,
        label: 'تحرك السيارة بسرعة 24 كم/س — بدء التحقق',
        patch: {
          speedKmh: 24,
        },
      },
    ],
  },
];

export const SCENARIO_PRESETS_EN: ScenarioPreset[] = [
  {
    id: 'walk-past-on-call',
    title: 'Walking past your car while on a call',
    summary: 'You are on a phone call walking near your car; Bluetooth briefly connects then disconnects.',
    expectedOutcome: 'Stays completely silent — never interrupts your call or plays Duaa.',
    steps: [
      {
        delayMs: 0,
        label: 'On a call walking at 4 km/h',
        patch: {
          bluetooth: 'disconnected',
          speedKmh: 4,
          onCall: true,
          voiceActivity: true,
          charging: false,
          userOverride: 'none',
        },
      },
      {
        delayMs: 1800,
        label: 'Phone briefly connects to car Bluetooth while passing by',
        patch: {
          bluetooth: 'my_car',
          speedKmh: 4,
        },
      },
      {
        delayMs: 3600,
        label: 'Walking away — Bluetooth disconnects',
        patch: {
          bluetooth: 'disconnected',
          speedKmh: 4,
        },
      },
    ],
  },
  {
    id: 'enter-on-call-then-drive',
    title: 'Entered on a call, hung up, then drove',
    summary: 'You enter the car on a call, start driving, and hang up shortly after.',
    expectedOutcome: 'Respects the call while driving, then gently plays Travel Duaa 4s after hang-up.',
    steps: [
      {
        delayMs: 0,
        label: 'Entering the car while speaking on a call',
        patch: {
          bluetooth: 'my_car',
          speedKmh: 0,
          onCall: true,
          voiceActivity: true,
          charging: true,
          userOverride: 'none',
        },
      },
      {
        delayMs: 2000,
        label: 'Driving at 38 km/h while still on the call',
        patch: {
          speedKmh: 38,
        },
      },
      {
        delayMs: 4200,
        label: 'Call ended while driving continues',
        patch: {
          onCall: false,
          voiceActivity: false,
        },
      },
    ],
  },
  {
    id: 'passenger-other-car',
    title: 'Riding Uber or a friend’s car',
    summary: 'Moving at 55 km/h inside an unregistered vehicle.',
    expectedOutcome: 'Blocks automatic Duaa playback so it stays quiet for passengers.',
    steps: [
      {
        delayMs: 0,
        label: 'Inside another car (Uber) moving at 25 km/h',
        patch: {
          bluetooth: 'other_car',
          speedKmh: 25,
          onCall: false,
          voiceActivity: false,
          charging: false,
          userOverride: 'none',
        },
      },
      {
        delayMs: 2000,
        label: 'Cruising at 55 km/h on the road',
        patch: {
          speedKmh: 55,
        },
      },
    ],
  },
  {
    id: 'normal-entry-drive',
    title: 'Normal entry and start driving',
    summary: 'You enter your car, Bluetooth connects, then you drive off.',
    expectedOutcome: 'Silent standby while parked, then plays Travel Duaa once motion stabilizes.',
    steps: [
      {
        delayMs: 0,
        label: 'Engine started & Bluetooth connected (parked)',
        patch: {
          bluetooth: 'my_car',
          speedKmh: 0,
          onCall: false,
          voiceActivity: false,
          charging: true,
          userOverride: 'none',
        },
      },
      {
        delayMs: 2200,
        label: 'Car moving at 24 km/h — verifying dwell time',
        patch: {
          speedKmh: 24,
        },
      },
    ],
  },
];

export function getScenarios(lang: AppLanguage): ScenarioPreset[] {
  return lang === 'en' ? SCENARIO_PRESETS_EN : SCENARIO_PRESETS_AR;
}
