package com.drivesense.duaa.engine

import com.drivesense.duaa.model.AppLanguage
import com.drivesense.duaa.model.BluetoothConnectionType
import com.drivesense.duaa.model.EngineRules
import com.drivesense.duaa.model.EngineState
import com.drivesense.duaa.model.MediaConflictPolicy
import com.drivesense.duaa.model.SignalsSnapshot
import com.drivesense.duaa.model.UserOverride
import kotlin.math.ceil

data class TimingTracker(
    var motionSatisfiedSinceMs: Long? = null,
    var callEndedAtMs: Long? = null,
    var confirmedDriving: Boolean = false,
    private var previousOnCall: Boolean = false
) {
    fun updateSignals(signals: SignalsSnapshot, rules: EngineRules, nowMs: Long) {
        if (previousOnCall && !signals.onCall) {
            callEndedAtMs = nowMs
        } else if (signals.onCall) {
            callEndedAtMs = null
        }
        previousOnCall = signals.onCall

        val immediateBt = rules.triggerOnBluetoothImmediately &&
            signals.bluetoothType == BluetoothConnectionType.MY_CAR
        val speedConfirmed = immediateBt || signals.speedKmh >= rules.speedThresholdKmh
        val hasCarCandidate = signals.bluetoothType == BluetoothConnectionType.MY_CAR ||
            (!rules.requireKnownCarBluetooth && speedConfirmed)

        if (speedConfirmed && hasCarCandidate && !signals.onCall && signals.userOverride == UserOverride.NONE) {
            if (motionSatisfiedSinceMs == null) {
                motionSatisfiedSinceMs = nowMs
            }
        } else {
            motionSatisfiedSinceMs = null
        }

        if (signals.bluetoothType != BluetoothConnectionType.MY_CAR ||
            signals.userOverride != UserOverride.NONE
        ) {
            confirmedDriving = false
        }
    }
}

data class EvaluationOutput(
    val state: EngineState,
    val reason: String,
    val audioAllowed: Boolean,
    val nextConfirmedDriving: Boolean
)

object ContextEvaluator {
    fun evaluate(
        signals: SignalsSnapshot,
        rules: EngineRules,
        tracker: TimingTracker,
        nowMs: Long
    ): EvaluationOutput {
        val isEn = rules.language == AppLanguage.ENGLISH

        if (signals.userOverride == UserOverride.PASSENGER || signals.userOverride == UserOverride.SNOOZED) {
            return EvaluationOutput(
                state = EngineState.PASSENGER_PAUSED,
                reason = if (isEn) {
                    "Auto playback paused manually (Passenger / Snoozed)."
                } else {
                    "تم إيقاف التشغيل التلقائي يدوياً (وضع الراكب / مؤجّل)."
                },
                audioAllowed = false,
                nextConfirmedDriving = false
            )
        }

        val hasMyCarBt = signals.bluetoothType == BluetoothConnectionType.MY_CAR
        val hasOtherCarBt = signals.bluetoothType == BluetoothConnectionType.OTHER_CAR
        val immediateBt = rules.triggerOnBluetoothImmediately && hasMyCarBt
        val speedConfirmed = immediateBt || signals.speedKmh >= rules.speedThresholdKmh

        if (hasOtherCarBt && rules.requireKnownCarBluetooth) {
            return EvaluationOutput(
                state = EngineState.PASSENGER_PAUSED,
                reason = if (isEn) {
                    "Connected to an unregistered car — auto playback blocked."
                } else {
                    "متصل بسيارة أخرى غير مسجلة ضمن سياراتك — تم منع التشغيل."
                },
                audioAllowed = false,
                nextConfirmedDriving = false
            )
        }

        val inCarContext = hasMyCarBt || (!rules.requireKnownCarBluetooth && speedConfirmed)
        if (!inCarContext && !tracker.confirmedDriving) {
            return EvaluationOutput(
                state = EngineState.IDLE,
                reason = if (isEn) {
                    "Not connected to any of your saved car Bluetooth devices."
                } else {
                    "غير متصل ببلوتوث أي من سياراتك المسجلة."
                },
                audioAllowed = false,
                nextConfirmedDriving = false
            )
        }

        if (rules.autoDeferOnCall && signals.onCall) {
            return EvaluationOutput(
                state = EngineState.CALL_DEFERRED,
                reason = if (isEn) {
                    "Active phone call — Duaa playback is blocked out of respect."
                } else {
                    "مكالمة نشطة الآن — تم حجب تشغيل دعاء السفر احتراماً للمكالمة."
                },
                audioAllowed = false,
                nextConfirmedDriving = tracker.confirmedDriving && hasMyCarBt
            )
        }

        val postCallElapsedSec = tracker.callEndedAtMs?.let { (nowMs - it) / 1000.0 } ?: Double.POSITIVE_INFINITY
        if (rules.autoDeferOnCall && !signals.onCall && postCallElapsedSec < rules.postCallGraceSeconds) {
            val remaining = ceil(rules.postCallGraceSeconds - postCallElapsedSec).toInt().coerceAtLeast(1)
            return EvaluationOutput(
                state = EngineState.CALL_DEFERRED,
                reason = if (isEn) {
                    "Post-call quiet grace period (${remaining}s remaining)."
                } else {
                    "فترة هدوء بعد انتهاء المكالمة (متبقي $remaining ث)."
                },
                audioAllowed = false,
                nextConfirmedDriving = tracker.confirmedDriving && hasMyCarBt
            )
        }

        if (signals.mediaPlaying && rules.mediaConflictPolicy == MediaConflictPolicy.WAIT && !tracker.confirmedDriving) {
            return EvaluationOutput(
                state = EngineState.STANDBY,
                reason = if (isEn) {
                    "Quran or other audio is playing — waiting for it to pause."
                } else {
                    "يوجد قرآن أو صوتيات تعمل الآن — ينتظر التطبيق توقفها."
                },
                audioAllowed = false,
                nextConfirmedDriving = false
            )
        }

        if (tracker.confirmedDriving && hasMyCarBt) {
            val mediaBlocked = signals.mediaPlaying && rules.mediaConflictPolicy == MediaConflictPolicy.WAIT
            return EvaluationOutput(
                state = EngineState.ACTIVE_DRIVING,
                reason = if (isEn) {
                    "Your car drive is confirmed with no active call."
                } else {
                    "تم تأكيد قيادتك لسيارتك بدون مكالمة نشطة."
                },
                audioAllowed = !mediaBlocked,
                nextConfirmedDriving = true
            )
        }

        if (!speedConfirmed) {
            return EvaluationOutput(
                state = EngineState.STANDBY,
                reason = if (isEn) {
                    "Car Bluetooth connected, speed (${signals.speedKmh.toInt()} km/h) is below driving threshold (${rules.speedThresholdKmh} km/h)."
                } else {
                    "بلوتوث سيارتك متصل، لكن السرعة (${signals.speedKmh.toInt()} كم/س) أقل من حد القيادة (${rules.speedThresholdKmh} كم/س)."
                },
                audioAllowed = false,
                nextConfirmedDriving = false
            )
        }

        if (!immediateBt) {
            val motionElapsedSec = tracker.motionSatisfiedSinceMs?.let { (nowMs - it) / 1000.0 } ?: 0.0
            if (motionElapsedSec < rules.dwellSeconds) {
                val remaining = ceil(rules.dwellSeconds - motionElapsedSec).toInt().coerceAtLeast(1)
                return EvaluationOutput(
                    state = EngineState.STANDBY,
                    reason = if (isEn) {
                        "Verifying sustained driving motion (${remaining}s)..."
                    } else {
                        "جاري التحقق من ثبات الحركة ($remaining ث)..."
                    },
                    audioAllowed = false,
                    nextConfirmedDriving = false
                )
            }
        }

        return EvaluationOutput(
            state = EngineState.ACTIVE_DRIVING,
            reason = if (isEn) {
                if (immediateBt) {
                    "Car Bluetooth connected (instant trigger active) with no active call."
                } else {
                    "All gates passed: your car connected, real motion confirmed, no active call."
                }
            } else {
                if (immediateBt) {
                    "اتصل بلوتوث سيارتك (التشغيل الفوري مُفعل) ولا توجد مكالمة."
                } else {
                    "اكتملت الشروط: سيارتك متصلة، تحركت فعلياً، ولا توجد مكالمة."
                }
            },
            audioAllowed = !(signals.mediaPlaying && rules.mediaConflictPolicy == MediaConflictPolicy.WAIT),
            nextConfirmedDriving = true
        )
    }
}
