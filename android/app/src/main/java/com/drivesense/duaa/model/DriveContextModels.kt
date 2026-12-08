package com.drivesense.duaa.model

enum class AppLanguage(val code: String) {
    ARABIC("ar"),
    ENGLISH("en")
}

enum class EngineState(val arabicLabel: String, val englishLabel: String) {
    IDLE("خامل — خارج السيارة", "Idle — Outside Car"),
    CALL_DEFERRED("انتظار صامت — مكالمة نشطة", "Silent Hold — Active Call"),
    STANDBY("استعداد صامت — بانتظار تأكيد الحركة", "Standby — Waiting for Motion"),
    ACTIVE_DRIVING("وضع القيادة مُفعّل", "Active Driving Mode"),
    PASSENGER_PAUSED("متوقف — وضع الراكب", "Paused — Passenger Mode");

    fun label(isEnglish: Boolean): String = if (isEnglish) englishLabel else arabicLabel
}

enum class BluetoothConnectionType {
    DISCONNECTED,
    MY_CAR,
    OTHER_CAR
}

enum class UserOverride {
    NONE,
    PASSENGER,
    SNOOZED
}

enum class MediaConflictPolicy {
    DUCK,
    WAIT
}

enum class DuaaPlaybackState(val arabicLabel: String, val englishLabel: String) {
    IDLE("في انتظار تأكيد القيادة", "Waiting for driving confirmation"),
    PLAYING("جاري التلاوة الآن", "Reciting now"),
    COMPLETED("تم تشغيله لهذه الرحلة", "Played for this trip"),
    INTERRUPTED_BY_CALL("توقف مؤقتاً لاحترام المكالمة", "Paused to respect active call");

    fun label(isEnglish: Boolean): String = if (isEnglish) englishLabel else arabicLabel
}

enum class ActiveAudioTrack(val arabicLabel: String, val englishLabel: String) {
    DUAA_SAFAR("دعاء السفر الكامل", "Full Travel Duaa"),
    DUAA_RIDING("دعاء الركوب المختصر", "Short Riding Duaa"),
    DUAA_RETURN("صيغة الرجوع من السفر", "Return Trip Phrase"),
    ADKAR_SABAH("أذكار الصباح", "Morning Adhkar"),
    ADKAR_MASAA("أذكار المساء", "Evening Adhkar"),
    CUSTOM("ملف صوتي مخصص", "Custom Audio Track");

    fun label(isEnglish: Boolean): String = if (isEnglish) englishLabel else arabicLabel
}

data class EngineRules(
    val language: AppLanguage = AppLanguage.ARABIC,
    val savedCarMacs: Set<String> = emptySet(),
    val savedCarNames: Map<String, String> = emptyMap(),
    val speedThresholdKmh: Int = 12,
    val dwellSeconds: Int = 3,
    val postCallGraceSeconds: Int = 4,
    val quickStopGraceMinutes: Int = 5,
    val autoDeferOnCall: Boolean = true,
    val requireKnownCarBluetooth: Boolean = true,
    val triggerOnBluetoothImmediately: Boolean = true,
    val shortTripRidingOnly: Boolean = false,
    val autoPlayMorningEveningAdhkar: Boolean = false,
    val autoReturnPhraseAfterHours: Int = 2,
    val playOncePerTrip: Boolean = true,
    val mediaConflictPolicy: MediaConflictPolicy = MediaConflictPolicy.DUCK,
    val ensureAudibleVolume: Boolean = true,
    val targetVolumePercent: Int = 70,
    val nightQuietMode: Boolean = true,
    val nightVolumePercent: Int = 35,
    val enableReturnDuaa: Boolean = true,
    val customAudioUri: String? = null,
    val customAudioLabel: String? = null,
    val monitorEnabled: Boolean = true
)

data class SignalsSnapshot(
    val bluetoothType: BluetoothConnectionType = BluetoothConnectionType.DISCONNECTED,
    val connectedDeviceName: String? = null,
    val speedKmh: Float = 0f,
    val onCall: Boolean = false,
    val mediaPlaying: Boolean = false,
    val isNightHours: Boolean = false,
    val userOverride: UserOverride = UserOverride.NONE
)

data class DriveSnapshot(
    val signals: SignalsSnapshot = SignalsSnapshot(),
    val state: EngineState = EngineState.IDLE,
    val reason: String = "في انتظار اتصال بلوتوث سيارتك.",
    val duaaState: DuaaPlaybackState = DuaaPlaybackState.IDLE,
    val activeAudioTrack: ActiveAudioTrack = ActiveAudioTrack.DUAA_SAFAR,
    val duaaPlayedThisTrip: Boolean = false,
    val duaaPositionMs: Long = 0L,
    val duaaDurationMs: Long = 0L,
    val withinQuickStopGrace: Boolean = false,
    val serviceRunning: Boolean = false,
    val totalDuaaPlaysCount: Int = 0,
    val tasbeehCount: Int = 0,
    val lastEventLog: List<String> = emptyList()
)

data class PairedCarDevice(
    val name: String,
    val macAddress: String
)
