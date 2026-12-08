export type AppLanguage = 'ar' | 'en';

export type BluetoothState =
  | 'disconnected'
  | 'my_car'
  | 'family_car'
  | 'other_car';

export type UserOverride = 'none' | 'passenger' | 'snoozed';

export type MediaConflictPolicy = 'duck' | 'wait';

export type EngineState =
  | 'IDLE'
  | 'CALL_DEFERRED'
  | 'STANDBY'
  | 'ACTIVE_DRIVING'
  | 'PASSENGER_PAUSED';

export interface Signals {
  bluetooth: BluetoothState;
  speedKmh: number;
  onCall: boolean;
  voiceActivity: boolean;
  mediaPlaying: boolean;
  charging: boolean;
  nightTime: boolean;
  isReturnTrip: boolean;
  userOverride: UserOverride;
}

export interface EngineRules {
  speedThresholdKmh: number;
  dwellSeconds: number;
  postCallGraceSeconds: number;
  quickStopGraceMinutes: number;
  respectMicActivity: boolean;
  requireKnownCarBluetooth: boolean;
  triggerOnBluetoothImmediately: boolean;
  shortTripRidingOnly: boolean;
  autoPlayMorningEveningAdhkar: boolean;
  autoDeferOnCall: boolean;
  playOncePerTrip: boolean;
  mediaConflictPolicy: MediaConflictPolicy;
  ensureAudibleVolume: boolean;
  targetVolumePercent: number;
  nightQuietMode: boolean;
  nightVolumePercent: number;
  enableReturnDuaa: boolean;
}

export type ActiveAudioTrack =
  | 'duaa_safar'
  | 'duaa_riding'
  | 'duaa_return'
  | 'adkar_sabah'
  | 'adkar_masaa'
  | 'custom';

export type DuaaStatus =
  | 'idle'
  | 'playing'
  | 'completed'
  | 'interrupted_by_call';

export interface GateResult {
  id: 'call' | 'mic' | 'media' | 'identity' | 'motion';
  label: string;
  status: 'pass' | 'block' | 'wait';
  detail: string;
}

export interface EngineTiming {
  motionSatisfiedSince: number | null;
  callEndedAt: number | null;
  lastDisconnectedAt: number | null;
  lastDuaaPlayedAt: number | null;
  confirmedDriving: boolean;
}

export interface EngineEvaluation {
  state: EngineState;
  headline: string;
  reason: string;
  audioAllowed: boolean;
  uiReady: boolean;
  gates: GateResult[];
  progressPercent: number;
  remainingSeconds: number;
  effectiveVolumePercent: number;
  withinQuickStopGrace: boolean;
}

export interface DecisionLogEntry {
  id: string;
  timestamp: string;
  state: EngineState;
  title: string;
  detail: string;
  kind: 'blocked' | 'activated' | 'standby' | 'reset';
}

export interface ScenarioStep {
  delayMs: number;
  label: string;
  patch: Partial<Signals>;
}

export interface ScenarioPreset {
  id: string;
  title: string;
  summary: string;
  expectedOutcome: string;
  steps: ScenarioStep[];
}
