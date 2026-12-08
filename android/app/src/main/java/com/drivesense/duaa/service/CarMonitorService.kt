package com.drivesense.duaa.service

import android.Manifest
import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.location.Location
import android.media.AudioManager
import android.os.Build
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.drivesense.duaa.R
import com.drivesense.duaa.audio.DuaaAudioPlayer
import com.drivesense.duaa.data.RulesStore
import com.drivesense.duaa.engine.ContextEvaluator
import com.drivesense.duaa.engine.TimingTracker
import com.drivesense.duaa.model.ActiveAudioTrack
import com.drivesense.duaa.model.AppLanguage
import com.drivesense.duaa.model.BluetoothConnectionType
import com.drivesense.duaa.model.DuaaPlaybackState
import com.drivesense.duaa.model.EngineRules
import com.drivesense.duaa.model.EngineState
import com.drivesense.duaa.model.SignalsSnapshot
import com.drivesense.duaa.model.UserOverride
import com.drivesense.duaa.ui.MainActivity
import com.drivesense.duaa.widget.DuaaWidgetProvider
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class CarMonitorService : Service() {

    companion object {
        const val ACTION_START = "com.drivesense.duaa.action.START"
        const val ACTION_STOP = "com.drivesense.duaa.action.STOP"
        const val ACTION_BT_CONNECTED = "com.drivesense.duaa.action.BT_CONNECTED"
        const val ACTION_BT_DISCONNECTED = "com.drivesense.duaa.action.BT_DISCONNECTED"
        const val ACTION_TOGGLE_PASSENGER = "com.drivesense.duaa.action.TOGGLE_PASSENGER"
        const val ACTION_TEST_DUAA = "com.drivesense.duaa.action.TEST_DUAA"
        const val ACTION_PLAY_RIDING = "com.drivesense.duaa.action.PLAY_RIDING"
        const val ACTION_PLAY_SABAH = "com.drivesense.duaa.action.PLAY_SABAH"
        const val ACTION_PLAY_MASAA = "com.drivesense.duaa.action.PLAY_MASAA"
        const val ACTION_STOP_DUAA = "com.drivesense.duaa.action.STOP_DUAA"
        const val ACTION_REFRESH_LANG = "com.drivesense.duaa.action.REFRESH_LANG"
        const val ACTION_UI_FOREGROUND = "com.drivesense.duaa.action.UI_FOREGROUND"
        const val ACTION_UI_BACKGROUND = "com.drivesense.duaa.action.UI_BACKGROUND"

        const val EXTRA_DEVICE_ADDRESS = "extra_device_address"
        const val EXTRA_DEVICE_NAME = "extra_device_name"

        private const val CHANNEL_ID = "car_monitor_channel"
        private const val NOTIFICATION_ID = 1042
    }

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var monitorLoopJob: Job? = null
    private var pendingPlaybackJob: Job? = null

    private lateinit var audioManager: AudioManager
    private lateinit var duaaPlayer: DuaaAudioPlayer
    private lateinit var fusedLocationClient: FusedLocationProviderClient

    private val timingTracker = TimingTracker()
    private val connectedSavedCarMacs = mutableSetOf<String>()
    private var currentSignals = SignalsSnapshot()
    private var previousEngineState = EngineState.IDLE
    private var duaaPlayedThisTrip = false
    private var duaaState = DuaaPlaybackState.IDLE
    private var activeAudioTrack = ActiveAudioTrack.DUAA_SAFAR
    private var locationActive = false
    private var uiVisible = false
    private var previousLocation: Location? = null

    private val locationCallback = object : LocationCallback() {
        override fun onLocationResult(result: LocationResult) {
            val loc = result.lastLocation ?: return
            val speedKmh = computeSpeedKmh(loc)
            currentSignals = currentSignals.copy(speedKmh = speedKmh)
            evaluateAndPublish()
        }
    }

    private val btReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            val device: BluetoothDevice? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java)
            } else {
                @Suppress("DEPRECATION")
                intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE)
            }
            val mac = device?.address ?: return
            val name = safeDeviceName(device)
            when (intent.action) {
                BluetoothDevice.ACTION_ACL_CONNECTED -> handleBluetoothConnected(mac, name)
                BluetoothDevice.ACTION_ACL_DISCONNECTED -> handleBluetoothDisconnected(mac)
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        RulesStore.init(this)
        audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        duaaPlayer = DuaaAudioPlayer(this)
        fusedLocationClient = LocationServices.getFusedLocationProviderClient(this)

        val isEn = isEnglish()
        createNotificationChannel()
        startForegroundCompat(
            if (isEn) "Car entry monitor active" else "مراقب دخول السيارة نشط"
        )

        val filter = IntentFilter().apply {
            addAction(BluetoothDevice.ACTION_ACL_CONNECTED)
            addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED)
        }
        ContextCompat.registerReceiver(
            this,
            btReceiver,
            filter,
            ContextCompat.RECEIVER_EXPORTED
        )

        checkAlreadyConnectedCarAudio()
        RulesStore.updateSnapshot { it.copy(serviceRunning = true) }
        DuaaWidgetProvider.updateAllWidgets(this)
        startMonitorLoop()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val isEn = isEnglish()
        when (intent?.action) {
            ACTION_STOP -> {
                duaaPlayer.stop()
                stopLocationUpdates()
                RulesStore.updateSnapshot { it.copy(serviceRunning = false) }
                DuaaWidgetProvider.updateAllWidgets(this)
                stopSelf()
                return START_NOT_STICKY
            }
            ACTION_BT_CONNECTED -> {
                val mac = intent.getStringExtra(EXTRA_DEVICE_ADDRESS)
                val name = intent.getStringExtra(EXTRA_DEVICE_NAME)
                if (!mac.isNullOrBlank()) {
                    handleBluetoothConnected(mac, name)
                }
            }
            ACTION_BT_DISCONNECTED -> {
                val mac = intent.getStringExtra(EXTRA_DEVICE_ADDRESS)
                if (!mac.isNullOrBlank()) {
                    handleBluetoothDisconnected(mac)
                }
            }
            ACTION_TOGGLE_PASSENGER -> {
                val nextOverride = if (currentSignals.userOverride == UserOverride.PASSENGER) {
                    UserOverride.NONE
                } else {
                    duaaPlayer.stop()
                    duaaState = DuaaPlaybackState.IDLE
                    UserOverride.PASSENGER
                }
                currentSignals = currentSignals.copy(userOverride = nextOverride)
                evaluateAndPublish()
                DuaaWidgetProvider.updateAllWidgets(this)
            }
            ACTION_TEST_DUAA -> {
                val useRidingOnly = RulesStore.rules.value.shortTripRidingOnly
                playQueueNow(
                    rawQueue = listOf(if (useRidingOnly) R.raw.duaa_riding else R.raw.duaa_safar),
                    allowCustom = true,
                    logMessage = if (isEn) "Manual Travel Duaa playback" else "تشغيل دعاء السفر يدوياً",
                    isAutoTripTrigger = false
                )
            }
            ACTION_PLAY_RIDING -> {
                playQueueNow(
                    rawQueue = listOf(R.raw.duaa_riding),
                    allowCustom = false,
                    logMessage = if (isEn) "Playing Short Riding Duaa" else "تشغيل دعاء الركوب المختصر",
                    isAutoTripTrigger = false
                )
            }
            ACTION_PLAY_SABAH -> {
                playQueueNow(
                    rawQueue = listOf(R.raw.adkar_sabah),
                    allowCustom = false,
                    logMessage = if (isEn) "Playing Morning Adhkar" else "تشغيل أذكار الصباح",
                    isAutoTripTrigger = false
                )
            }
            ACTION_PLAY_MASAA -> {
                playQueueNow(
                    rawQueue = listOf(R.raw.adkar_masaa),
                    allowCustom = false,
                    logMessage = if (isEn) "Playing Evening Adhkar" else "تشغيل أذكار المساء",
                    isAutoTripTrigger = false
                )
            }
            ACTION_STOP_DUAA -> {
                duaaPlayer.stop()
                duaaState = DuaaPlaybackState.COMPLETED
                RulesStore.appendLog(
                    "${timeNow()} · ${if (isEn) "Audio stopped manually" else "إيقاف الصوت يدوياً"}"
                )
                evaluateAndPublish()
                DuaaWidgetProvider.updateAllWidgets(this)
            }
            ACTION_REFRESH_LANG -> {
                updateNotification(previousEngineState.label(isEn))
                evaluateAndPublish()
                DuaaWidgetProvider.updateAllWidgets(this)
            }
            ACTION_UI_FOREGROUND -> {
                uiVisible = true
                startLocationUpdatesIfPermitted()
            }
            ACTION_UI_BACKGROUND -> {
                uiVisible = false
                if (connectedSavedCarMacs.isEmpty()) {
                    stopLocationUpdates()
                }
            }
        }
        return START_STICKY
    }

    private fun startMonitorLoop() {
        monitorLoopJob?.cancel()
        monitorLoopJob = serviceScope.launch {
            var loopCounter = 0
            while (isActive) {
                loopCounter += 1
                if (connectedSavedCarMacs.isEmpty() && loopCounter % 5 == 0) {
                    checkAlreadyConnectedCarAudio()
                }
                val isOnCall = isPhoneInCall()
                val isMusicPlaying = !duaaPlayer.isPlaying && audioManager.isMusicActive
                val isNight = isCurrentTimeNight()

                if (isOnCall != currentSignals.onCall ||
                    isMusicPlaying != currentSignals.mediaPlaying ||
                    isNight != currentSignals.isNightHours
                ) {
                    currentSignals = currentSignals.copy(
                        onCall = isOnCall,
                        mediaPlaying = isMusicPlaying,
                        isNightHours = isNight
                    )
                    if (isOnCall && duaaPlayer.isPlaying) {
                        pendingPlaybackJob?.cancel()
                        duaaPlayer.stop()
                        duaaState = DuaaPlaybackState.INTERRUPTED_BY_CALL
                        duaaPlayedThisTrip = false
                        val msg = if (isEnglish()) {
                            "Paused audio immediately for incoming call"
                        } else {
                            "إيقاف الصوت فوراً لبدء مكالمة"
                        }
                        RulesStore.appendLog("${timeNow()} · $msg")
                        DuaaWidgetProvider.updateAllWidgets(this@CarMonitorService)
                    }
                }
                evaluateAndPublish()
                delay(if (duaaPlayer.isPlaying) 400L else 1000L)
            }
        }
    }

    @SuppressLint("MissingPermission")
    private fun checkAlreadyConnectedCarAudio() {
        val canReadBt = Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
            ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.BLUETOOTH_CONNECT
            ) == PackageManager.PERMISSION_GRANTED
        if (!canReadBt) return

        val btManager = getSystemService(BluetoothManager::class.java) ?: return
        val adapter = btManager.adapter ?: return
        val rules = RulesStore.rules.value
        if (rules.savedCarMacs.isEmpty()) return

        listOf(BluetoothProfile.A2DP, BluetoothProfile.HEADSET).forEach { profileType ->
            adapter.getProfileProxy(
                this,
                object : BluetoothProfile.ServiceListener {
                    override fun onServiceConnected(profile: Int, proxy: BluetoothProfile) {
                        val matched = proxy.connectedDevices.firstOrNull { device ->
                            rules.savedCarMacs.any { it.equals(device.address, ignoreCase = true) }
                        }
                        if (matched != null) {
                            handleBluetoothConnected(matched.address, safeDeviceName(matched))
                        }
                        adapter.closeProfileProxy(profile, proxy)
                    }

                    override fun onServiceDisconnected(profile: Int) {}
                },
                profileType
            )
        }
    }

    private fun handleBluetoothConnected(mac: String, name: String?) {
        val rules = RulesStore.rules.value
        val isSavedCar = rules.savedCarMacs.any { it.equals(mac, ignoreCase = true) }

        if (isSavedCar) {
            val normalizedMac = mac.uppercase(Locale.US)
            val alreadyConnected = connectedSavedCarMacs.contains(normalizedMac)
            connectedSavedCarMacs.add(normalizedMac)

            currentSignals = currentSignals.copy(
                bluetoothType = BluetoothConnectionType.MY_CAR,
                connectedDeviceName = name ?: rules.savedCarNames[mac] ?: mac
            )
            if (!alreadyConnected) {
                val prefix = if (isEnglish()) "Saved car connected" else "اتصلت سيارتك"
                RulesStore.appendLog("${timeNow()} · $prefix: ${name ?: mac}")
            }
            startLocationUpdatesIfPermitted()
            evaluateAndPublish()
            DuaaWidgetProvider.updateAllWidgets(this)
            return
        }

        // Ignore non-car devices (e.g., Galaxy Watch, earbuds) whenever a saved car is connected
        if (connectedSavedCarMacs.isNotEmpty() || currentSignals.bluetoothType == BluetoothConnectionType.MY_CAR) {
            return
        }

        // Only treat unregistered devices as OTHER_CAR when no saved car is active
        currentSignals = currentSignals.copy(
            bluetoothType = BluetoothConnectionType.OTHER_CAR,
            connectedDeviceName = name ?: mac
        )
        evaluateAndPublish()
        DuaaWidgetProvider.updateAllWidgets(this)
    }

    private fun handleBluetoothDisconnected(mac: String) {
        val normalizedMac = mac.uppercase(Locale.US)
        val removedSaved = connectedSavedCarMacs.removeAll { it.equals(normalizedMac, ignoreCase = true) }

        if (removedSaved) {
            if (connectedSavedCarMacs.isNotEmpty()) {
                return
            }
            pendingPlaybackJob?.cancel()
            duaaPlayer.stop()
            if (!uiVisible) {
                stopLocationUpdates()
            }
            duaaPlayedThisTrip = false
            duaaState = DuaaPlaybackState.IDLE
            currentSignals = currentSignals.copy(
                bluetoothType = BluetoothConnectionType.DISCONNECTED,
                connectedDeviceName = null,
                speedKmh = 0f,
                userOverride = UserOverride.NONE
            )
            val msg = if (isEnglish()) "Car Bluetooth disconnected" else "انفصل بلوتوث السيارة"
            RulesStore.appendLog("${timeNow()} · $msg")
            evaluateAndPublish()
            DuaaWidgetProvider.updateAllWidgets(this)
            return
        }

        // Never let watches/earbuds disconnecting interrupt an active saved-car session
        if (connectedSavedCarMacs.isEmpty() && currentSignals.bluetoothType == BluetoothConnectionType.OTHER_CAR) {
            currentSignals = currentSignals.copy(
                bluetoothType = BluetoothConnectionType.DISCONNECTED,
                connectedDeviceName = null,
                speedKmh = 0f,
                userOverride = UserOverride.NONE
            )
            evaluateAndPublish()
            DuaaWidgetProvider.updateAllWidgets(this)
        }
    }

    private fun evaluateAndPublish() {
        val rules = RulesStore.rules.value
        val isEn = rules.language == AppLanguage.ENGLISH
        val now = System.currentTimeMillis()
        timingTracker.updateSignals(currentSignals, rules, now)
        val result = ContextEvaluator.evaluate(currentSignals, rules, timingTracker, now)
        timingTracker.confirmedDriving = result.nextConfirmedDriving

        val withinQuickStop = isWithinQuickStopGrace(rules, now)

        if (result.state != previousEngineState) {
            previousEngineState = result.state
            val stateTitle = result.state.label(isEn)
            RulesStore.appendLog("${timeNow()} · $stateTitle")
            updateNotification(stateTitle)
        }

        if (result.state == EngineState.ACTIVE_DRIVING && result.audioAllowed) {
            if (withinQuickStop && !duaaPlayedThisTrip) {
                duaaPlayedThisTrip = true
                duaaState = DuaaPlaybackState.COMPLETED
                val skipMsg = if (isEn) {
                    "Quick stop (< ${rules.quickStopGraceMinutes}m) — Duaa skipped"
                } else {
                    "توقف سريع (< ${rules.quickStopGraceMinutes} د) — لم يُعد الدعاء"
                }
                RulesStore.appendLog("${timeNow()} · $skipMsg")
            } else if (!duaaPlayedThisTrip && !duaaPlayer.isPlaying && pendingPlaybackJob?.isActive != true) {
                duaaPlayedThisTrip = true
                val delayMs = if (rules.triggerOnBluetoothImmediately) 2200L else 0L
                pendingPlaybackJob = serviceScope.launch {
                    if (delayMs > 0L) {
                        delay(delayMs)
                    }
                    val stillSafe = !isPhoneInCall() &&
                        currentSignals.userOverride == UserOverride.NONE &&
                        (connectedSavedCarMacs.isNotEmpty() || !RulesStore.rules.value.requireKnownCarBluetooth)
                    if (stillSafe) {
                        val autoQueue = buildAutoTripQueue(RulesStore.rules.value, System.currentTimeMillis())
                        playQueueNow(
                            rawQueue = autoQueue,
                            allowCustom = true,
                            logMessage = if (isEnglish()) "Auto-playing Travel Duaa" else "تشغيل دعاء السفر تلقائياً",
                            isAutoTripTrigger = true
                        )
                    } else {
                        duaaPlayedThisTrip = false
                    }
                }
            }
        }

        RulesStore.updateSnapshot {
            it.copy(
                signals = currentSignals,
                state = result.state,
                reason = result.reason,
                duaaState = duaaState,
                activeAudioTrack = activeAudioTrack,
                duaaPlayedThisTrip = duaaPlayedThisTrip,
                duaaPositionMs = duaaPlayer.currentPositionMs(),
                duaaDurationMs = duaaPlayer.durationMs(),
                withinQuickStopGrace = withinQuickStop,
                serviceRunning = true
            )
        }
    }

    private fun buildAutoTripQueue(rules: EngineRules, nowMs: Long): List<Int> {
        val queue = mutableListOf<Int>()
        queue.add(if (rules.shortTripRidingOnly) R.raw.duaa_riding else R.raw.duaa_safar)

        val lastAt = RulesStore.lastDuaaPlayedAtMs
        val elapsedHours = if (lastAt > 0L) (nowMs - lastAt) / 3_600_000.0 else 0.0
        if (rules.enableReturnDuaa &&
            rules.autoReturnPhraseAfterHours > 0 &&
            elapsedHours >= rules.autoReturnPhraseAfterHours &&
            elapsedHours <= 14.0
        ) {
            queue.add(R.raw.duaa_return)
        }

        if (rules.autoPlayMorningEveningAdhkar) {
            val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
            when (hour) {
                in 4..11 -> queue.add(R.raw.adkar_sabah)
                in 15..22 -> queue.add(R.raw.adkar_masaa)
            }
        }
        return queue
    }

    private fun isWithinQuickStopGrace(rules: EngineRules, nowMs: Long): Boolean {
        if (rules.quickStopGraceMinutes <= 0) return false
        val lastAt = RulesStore.lastDuaaPlayedAtMs
        if (lastAt <= 0L) return false
        return (nowMs - lastAt) < rules.quickStopGraceMinutes * 60_000L
    }

    private fun playQueueNow(
        rawQueue: List<Int>,
        allowCustom: Boolean,
        logMessage: String,
        isAutoTripTrigger: Boolean
    ) {
        val rules = RulesStore.rules.value
        val isEn = rules.language == AppLanguage.ENGLISH
        val volumePercent = when {
            rules.nightQuietMode && isCurrentTimeNight() -> rules.nightVolumePercent
            rules.ensureAudibleVolume -> rules.targetVolumePercent
            else -> null
        }
        val customUri = if (allowCustom) rules.customAudioUri else null

        RulesStore.appendLog("${timeNow()} · $logMessage")
        duaaPlayer.playSequence(
            rawResIds = rawQueue,
            customAudioUri = customUri,
            volumePercent = volumePercent,
            onTrackChanged = { rawId ->
                activeAudioTrack = when {
                    !customUri.isNullOrBlank() && rawId == rawQueue.firstOrNull() -> ActiveAudioTrack.CUSTOM
                    rawId == R.raw.duaa_riding -> ActiveAudioTrack.DUAA_RIDING
                    rawId == R.raw.duaa_return -> ActiveAudioTrack.DUAA_RETURN
                    rawId == R.raw.adkar_sabah -> ActiveAudioTrack.ADKAR_SABAH
                    rawId == R.raw.adkar_masaa -> ActiveAudioTrack.ADKAR_MASAA
                    else -> ActiveAudioTrack.DUAA_SAFAR
                }
                updateNotification(activeAudioTrack.label(isEnglish()))
                DuaaWidgetProvider.updateAllWidgets(this@CarMonitorService)
            },
            onStarted = {
                duaaState = DuaaPlaybackState.PLAYING
                if (isAutoTripTrigger) {
                    duaaPlayedThisTrip = true
                    RulesStore.recordDuaaPlayed(this, System.currentTimeMillis())
                }
                DuaaWidgetProvider.updateAllWidgets(this@CarMonitorService)
            },
            onCompleted = {
                if (duaaState == DuaaPlaybackState.PLAYING) {
                    duaaState = DuaaPlaybackState.COMPLETED
                    updateNotification(previousEngineState.label(isEnglish()))
                    DuaaWidgetProvider.updateAllWidgets(this@CarMonitorService)
                }
            },
            onInterrupted = {
                duaaState = DuaaPlaybackState.INTERRUPTED_BY_CALL
                duaaPlayedThisTrip = false
                updateNotification(
                    if (isEnglish()) "Audio paused for active call" else "توقف الصوت لوجود مكالمة"
                )
                DuaaWidgetProvider.updateAllWidgets(this@CarMonitorService)
            }
        )
    }

    private fun isEnglish(): Boolean = RulesStore.rules.value.language == AppLanguage.ENGLISH

    private fun isCurrentTimeNight(): Boolean {
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        return hour in 0..4
    }

    private fun isPhoneInCall(): Boolean {
        val mode = audioManager.mode
        return mode == AudioManager.MODE_IN_CALL ||
            mode == AudioManager.MODE_IN_COMMUNICATION ||
            mode == AudioManager.MODE_RINGTONE
    }

    @SuppressLint("MissingPermission")
    private fun startLocationUpdatesIfPermitted() {
        if (locationActive) return
        val hasFine = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val hasCoarse = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        if (!hasFine && !hasCoarse) return

        val priority = if (hasFine) {
            Priority.PRIORITY_HIGH_ACCURACY
        } else {
            Priority.PRIORITY_BALANCED_POWER_ACCURACY
        }
        val request = LocationRequest.Builder(priority, 1200L)
            .setMinUpdateIntervalMillis(800L)
            .setMinUpdateDistanceMeters(0f)
            .build()
        fusedLocationClient.requestLocationUpdates(
            request,
            locationCallback,
            Looper.getMainLooper()
        )
        fusedLocationClient.lastLocation.addOnSuccessListener { loc ->
            if (loc != null && loc.hasSpeed()) {
                val kmh = (loc.speed * 3.6f).let { if (it < 1.8f) 0f else it }
                currentSignals = currentSignals.copy(speedKmh = kmh)
                evaluateAndPublish()
            }
        }
        locationActive = true
    }

    private fun stopLocationUpdates() {
        if (!locationActive) return
        fusedLocationClient.removeLocationUpdates(locationCallback)
        locationActive = false
        previousLocation = null
    }

    private fun computeSpeedKmh(loc: Location): Float {
        val rawSpeed = when {
            loc.hasSpeed() && loc.speed >= 0f -> loc.speed * 3.6f
            previousLocation != null -> {
                val prev = previousLocation!!
                val dtSec = (loc.time - prev.time) / 1000f
                val distM = prev.distanceTo(loc)
                if (dtSec in 0.5f..12f && loc.accuracy <= 40f && distM >= 2.5f) {
                    (distM / dtSec) * 3.6f
                } else {
                    0f
                }
            }
            else -> 0f
        }
        previousLocation = loc
        val clamped = rawSpeed.coerceIn(0f, 220f)
        return if (clamped < 1.8f) 0f else clamped
    }

    @SuppressLint("MissingPermission")
    private fun safeDeviceName(device: BluetoothDevice): String? {
        val canReadBt = Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
            ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.BLUETOOTH_CONNECT
            ) == PackageManager.PERMISSION_GRANTED
        return if (canReadBt) device.name else null
    }

    private fun startForegroundCompat(contentText: String) {
        val notification = buildNotification(contentText)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            val hasLocation = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            val serviceTypes = if (hasLocation) {
                ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE or
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
            } else {
                ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
            }
            try {
                ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, serviceTypes)
            } catch (_: SecurityException) {
                ServiceCompat.startForeground(
                    this,
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
                )
            }
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun updateNotification(text: String) {
        val manager = getSystemService(NotificationManager::class.java)
        manager?.notify(NOTIFICATION_ID, buildNotification(text))
    }

    private fun buildNotification(contentText: String): Notification {
        val isEn = isEnglish()
        val openIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val stopDuaaIntent = PendingIntent.getService(
            this,
            1,
            Intent(this, CarMonitorService::class.java).apply { action = ACTION_STOP_DUAA },
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val passengerIntent = PendingIntent.getService(
            this,
            2,
            Intent(this, CarMonitorService::class.java).apply { action = ACTION_TOGGLE_PASSENGER },
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(if (isEn) "Duaa AlSafar Smart" else "دعاء السفر الذكي")
            .setContentText(contentText)
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setContentIntent(openIntent)
            .addAction(0, if (isEn) "Stop Audio" else "إيقاف الصوت", stopDuaaIntent)
            .addAction(0, if (isEn) "I'm a Passenger" else "أنا راكب", passengerIntent)
            .setOngoing(true)
            .setSilent(true)
            .build()
    }

    private fun createNotificationChannel() {
        val manager = getSystemService(NotificationManager::class.java) ?: return
        val isEn = isEnglish()
        val channel = NotificationChannel(
            CHANNEL_ID,
            if (isEn) "Car Entry Monitor" else "مراقب دخول السيارة",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = if (isEn) {
                "Monitors car Bluetooth and call state to play Travel Duaa safely"
            } else {
                "يراقب اتصال بلوتوث السيارة وحالة المكالمة لتشغيل دعاء السفر"
            }
            setShowBadge(false)
        }
        manager.createNotificationChannel(channel)
    }

    private fun timeNow(): String {
        return SimpleDateFormat("HH:mm:ss", Locale.US).format(Date())
    }

    override fun onDestroy() {
        super.onDestroy()
        pendingPlaybackJob?.cancel()
        duaaPlayer.stop()
        stopLocationUpdates()
        monitorLoopJob?.cancel()
        serviceScope.cancel()
        try {
            unregisterReceiver(btReceiver)
        } catch (_: IllegalArgumentException) {
            // Ignore
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
