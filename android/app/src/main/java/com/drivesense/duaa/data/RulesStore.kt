package com.drivesense.duaa.data

import android.content.Context
import android.content.SharedPreferences
import com.drivesense.duaa.model.AppLanguage
import com.drivesense.duaa.model.DriveSnapshot
import com.drivesense.duaa.model.EngineRules
import com.drivesense.duaa.model.MediaConflictPolicy
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONArray
import org.json.JSONObject

object RulesStore {
    private const val PREFS_NAME = "duaa_safar_rules_prefs"
    private const val KEY_LANGUAGE = "app_language"
    private const val KEY_CAR_MACS = "car_macs_set"
    private const val KEY_CAR_NAMES_JSON = "car_names_json"
    private const val KEY_SPEED_THRESHOLD = "speed_threshold"
    private const val KEY_DWELL_SEC = "dwell_seconds"
    private const val KEY_GRACE_SEC = "grace_seconds"
    private const val KEY_QUICK_STOP_MIN = "quick_stop_minutes"
    private const val KEY_DEFER_CALL = "defer_call"
    private const val KEY_REQUIRE_CAR_BT = "require_car_bt"
    private const val KEY_ONCE_PER_TRIP = "once_per_trip"
    private const val KEY_MEDIA_POLICY = "media_policy"
    private const val KEY_ENSURE_VOL = "ensure_audible_vol"
    private const val KEY_TARGET_VOL = "target_vol_pct"
    private const val KEY_NIGHT_QUIET = "night_quiet_mode"
    private const val KEY_NIGHT_VOL = "night_vol_pct"
    private const val KEY_RETURN_DUAA = "enable_return_duaa"
    private const val KEY_CUSTOM_AUDIO_URI = "custom_audio_uri"
    private const val KEY_CUSTOM_AUDIO_LABEL = "custom_audio_label"
    private const val KEY_MONITOR_ENABLED = "monitor_enabled"
    private const val KEY_LAST_DUAA_AT = "last_duaa_played_at"
    private const val KEY_EVENT_LOG_JSON = "event_log_json"

    private val _rules = MutableStateFlow(EngineRules())
    val rules: StateFlow<EngineRules> = _rules.asStateFlow()

    private val _snapshot = MutableStateFlow(DriveSnapshot())
    val snapshot: StateFlow<DriveSnapshot> = _snapshot.asStateFlow()

    @Volatile
    var lastDuaaPlayedAtMs: Long = 0L
        private set

    private var initialized = false
    private var appContext: Context? = null

    fun init(context: Context) {
        if (initialized) return
        appContext = context.applicationContext
        val prefs = prefs(context)

        val langName = prefs.getString(KEY_LANGUAGE, AppLanguage.ARABIC.name)
        val language = runCatching { AppLanguage.valueOf(langName ?: AppLanguage.ARABIC.name) }
            .getOrDefault(AppLanguage.ARABIC)

        val savedMacs = prefs.getStringSet(KEY_CAR_MACS, emptySet())?.toSet() ?: emptySet()
        val namesMap = decodeMap(prefs.getString(KEY_CAR_NAMES_JSON, "{}"))
        val policyName = prefs.getString(KEY_MEDIA_POLICY, MediaConflictPolicy.DUCK.name)
        val policy = runCatching { MediaConflictPolicy.valueOf(policyName ?: "DUCK") }
            .getOrDefault(MediaConflictPolicy.DUCK)

        _rules.value = EngineRules(
            language = language,
            savedCarMacs = savedMacs,
            savedCarNames = namesMap,
            speedThresholdKmh = prefs.getInt(KEY_SPEED_THRESHOLD, 12),
            dwellSeconds = prefs.getInt(KEY_DWELL_SEC, 3),
            postCallGraceSeconds = prefs.getInt(KEY_GRACE_SEC, 4),
            quickStopGraceMinutes = prefs.getInt(KEY_QUICK_STOP_MIN, 15),
            autoDeferOnCall = prefs.getBoolean(KEY_DEFER_CALL, true),
            requireKnownCarBluetooth = prefs.getBoolean(KEY_REQUIRE_CAR_BT, true),
            playOncePerTrip = prefs.getBoolean(KEY_ONCE_PER_TRIP, true),
            mediaConflictPolicy = policy,
            ensureAudibleVolume = prefs.getBoolean(KEY_ENSURE_VOL, true),
            targetVolumePercent = prefs.getInt(KEY_TARGET_VOL, 70),
            nightQuietMode = prefs.getBoolean(KEY_NIGHT_QUIET, true),
            nightVolumePercent = prefs.getInt(KEY_NIGHT_VOL, 35),
            enableReturnDuaa = prefs.getBoolean(KEY_RETURN_DUAA, true),
            customAudioUri = prefs.getString(KEY_CUSTOM_AUDIO_URI, null),
            customAudioLabel = prefs.getString(KEY_CUSTOM_AUDIO_LABEL, null),
            monitorEnabled = prefs.getBoolean(KEY_MONITOR_ENABLED, true)
        )

        lastDuaaPlayedAtMs = prefs.getLong(KEY_LAST_DUAA_AT, 0L)
        val storedLogs = decodeList(prefs.getString(KEY_EVENT_LOG_JSON, "[]"))
        _snapshot.value = _snapshot.value.copy(lastEventLog = storedLogs)
        initialized = true
    }

    fun updateRules(context: Context, transform: (EngineRules) -> EngineRules) {
        init(context)
        val updated = transform(_rules.value)
        _rules.value = updated
        prefs(context).edit()
            .putString(KEY_LANGUAGE, updated.language.name)
            .putStringSet(KEY_CAR_MACS, updated.savedCarMacs)
            .putString(KEY_CAR_NAMES_JSON, encodeMap(updated.savedCarNames))
            .putInt(KEY_SPEED_THRESHOLD, updated.speedThresholdKmh)
            .putInt(KEY_DWELL_SEC, updated.dwellSeconds)
            .putInt(KEY_GRACE_SEC, updated.postCallGraceSeconds)
            .putInt(KEY_QUICK_STOP_MIN, updated.quickStopGraceMinutes)
            .putBoolean(KEY_DEFER_CALL, updated.autoDeferOnCall)
            .putBoolean(KEY_REQUIRE_CAR_BT, updated.requireKnownCarBluetooth)
            .putBoolean(KEY_ONCE_PER_TRIP, updated.playOncePerTrip)
            .putString(KEY_MEDIA_POLICY, updated.mediaConflictPolicy.name)
            .putBoolean(KEY_ENSURE_VOL, updated.ensureAudibleVolume)
            .putInt(KEY_TARGET_VOL, updated.targetVolumePercent)
            .putBoolean(KEY_NIGHT_QUIET, updated.nightQuietMode)
            .putInt(KEY_NIGHT_VOL, updated.nightVolumePercent)
            .putBoolean(KEY_RETURN_DUAA, updated.enableReturnDuaa)
            .putString(KEY_CUSTOM_AUDIO_URI, updated.customAudioUri)
            .putString(KEY_CUSTOM_AUDIO_LABEL, updated.customAudioLabel)
            .putBoolean(KEY_MONITOR_ENABLED, updated.monitorEnabled)
            .apply()
    }

    fun recordDuaaPlayed(context: Context, timestampMs: Long) {
        lastDuaaPlayedAtMs = timestampMs
        prefs(context).edit().putLong(KEY_LAST_DUAA_AT, timestampMs).apply()
    }

    fun updateSnapshot(transform: (DriveSnapshot) -> DriveSnapshot) {
        _snapshot.value = transform(_snapshot.value)
    }

    fun appendLog(entry: String) {
        val nextLogs = (listOf(entry) + _snapshot.value.lastEventLog).take(30)
        _snapshot.value = _snapshot.value.copy(lastEventLog = nextLogs)
        appContext?.let { ctx ->
            prefs(ctx).edit().putString(KEY_EVENT_LOG_JSON, encodeList(nextLogs)).apply()
        }
    }

    fun clearLogs(context: Context) {
        _snapshot.value = _snapshot.value.copy(lastEventLog = emptyList())
        prefs(context).edit().putString(KEY_EVENT_LOG_JSON, "[]").apply()
    }

    private fun encodeMap(map: Map<String, String>): String {
        val obj = JSONObject()
        map.forEach { (k, v) -> obj.put(k, v) }
        return obj.toString()
    }

    private fun decodeMap(raw: String?): Map<String, String> {
        if (raw.isNullOrBlank()) return emptyMap()
        return runCatching {
            val obj = JSONObject(raw)
            val result = mutableMapOf<String, String>()
            val keys = obj.keys()
            while (keys.hasNext()) {
                val key = keys.next()
                result[key] = obj.optString(key, key)
            }
            result
        }.getOrDefault(emptyMap())
    }

    private fun encodeList(items: List<String>): String {
        val arr = JSONArray()
        items.forEach { arr.put(it) }
        return arr.toString()
    }

    private fun decodeList(raw: String?): List<String> {
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            val arr = JSONArray(raw)
            List(arr.length()) { idx -> arr.optString(idx, "") }.filter { it.isNotBlank() }
        }.getOrDefault(emptyList())
    }

    private fun prefs(context: Context): SharedPreferences {
        return context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    }
}
