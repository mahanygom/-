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
import android.media.AudioManager
import android.os.Build
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.drivesense.duaa.audio.DuaaAudioPlayer
import com.drivesense.duaa.data.RulesStore
import com.drivesense.duaa.engine.ContextEvaluator
import com.drivesense.duaa.engine.TimingTracker
import com.drivesense.duaa.model.AppLanguage
import com.drivesense.duaa.model.BluetoothConnectionType
import com.drivesense.duaa.model.DuaaPlaybackState
import com.drivesense.duaa.model.EngineRules
import com.drivesense.duaa.model.EngineState
import com.drivesense.duaa.model.SignalsSnapshot
import com.drivesense.duaa.model.UserOverride
import com.drivesense.duaa.ui.MainActivity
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
        const val ACTION_STOP_DUAA = "com.drivesense.duaa.action.STOP_DUAA"
        const val ACTION_REFRESH_LANG = "com.drivesense.duaa.action.REFRESH_LANG"

        const val EXTRA_DEVICE_ADDRESS = "extra_device_address"
        const val EXTRA_DEVICE_NAME = "extra_device_name"

        private const val CHANNEL_ID = "car_monitor_channel"
        private const val NOTIFICATION_ID = 1042
    }

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var monitorLoopJob: Job? = null

    private lateinit var audioManager: AudioManager
    private lateinit var duaaPlayer: DuaaAudioPlayer
    private lateinit var fusedLocationClient: FusedLocationProviderClient

    private val timingTracker = TimingTracker()
    private var currentSignals = SignalsSnapshot()
    private var previousEngineState = EngineState.IDLE
    private var duaaPlayedThisTrip = false
    private var duaaState = DuaaPlaybackState.IDLE
    private var locationActive = false

    private val locationCallback = object : LocationCallback() {
        override fun onLocationResult(result: LocationResult) {
            val loc = result.lastLocation ?: return
            val speedKmh = if (loc.hasSpeed()) (loc.speed * 3.6f).coerceAtLeast(0f) else 0f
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
        startMonitorLoop()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val isEn = isEnglish()
        when (intent?.action) {
            ACTION_STOP -> {
                duaaPlayer.stop()
                stopLocationUpdates()
                RulesStore.updateSnapshot { it.copy(serviceRunning = false) }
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
                    UserOverride.PASSENGER
                }
                currentSignals = currentSignals.copy(userOverride = nextOverride)
                evaluateAndPublish()
            }
            ACTION_TEST_DUAA -> {
                playDuaaNow(
                    if (isEn) "Manual Travel Duaa playback" else "تشغيل دعاء السفر يدوياً",
                    isAutoTripTrigger = false
                )
            }
            ACTION_STOP_DUAA -> {
                duaaPlayer.stop()
                duaaState = DuaaPlaybackState.COMPLETED
                RulesStore.appendLog(
                    "${timeNow()} · ${if (isEn) "Duaa stopped from notification" else "إيقاف دعاء السفر من الإشعار"}"
                )
                evaluateAndPublish()
            }
            ACTION_REFRESH_LANG -> {
                updateNotification(previousEngineState.label(isEn))
                evaluateAndPublish()
            }
        }
        return START_STICKY
    }

    private fun startMonitorLoop() {
        monitorLoopJob?.cancel()
        monitorLoopJob = serviceScope.launch {
            while (isActive) {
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
                        duaaPlayer.stop()
                        duaaState = DuaaPlaybackState.INTERRUPTED_BY_CALL
                        duaaPlayedThisTrip = false
                        val msg = if (isEnglish()) {
                            "Paused Duaa immediately for incoming call"
                        } else {
                            "إيقاف دعاء السفر فوراً لبدء مكالمة"
                        }
                        RulesStore.appendLog("${timeNow()} · $msg")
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
        val type = if (isSavedCar) {
            BluetoothConnectionType.MY_CAR
        } else {
            BluetoothConnectionType.OTHER_CAR
        }

        currentSignals = currentSignals.copy(
            bluetoothType = type,
            connectedDeviceName = name ?: mac
        )
        val prefix = if (isEnglish()) "Bluetooth connected" else "اتصال بلوتوث"
        RulesStore.appendLog("${timeNow()} · $prefix: ${name ?: mac}")

        if (type == BluetoothConnectionType.MY_CAR) {
            startLocationUpdatesIfPermitted()
        }
        evaluateAndPublish()
    }

    private fun handleBluetoothDisconnected(mac: String) {
        val rules = RulesStore.rules.value
        val isSavedCar = rules.savedCarMacs.any { it.equals(mac, ignoreCase = true) }
        if (isSavedCar || currentSignals.bluetoothType != BluetoothConnectionType.DISCONNECTED) {
            duaaPlayer.stop()
            stopLocationUpdates()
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

            if (result.state == EngineState.ACTIVE_DRIVING && result.audioAllowed) {
                if (withinQuickStop) {
                    duaaPlayedThisTrip = true
                    duaaState = DuaaPlaybackState.COMPLETED
                    val skipMsg = if (isEn) {
                        "Quick stop (< ${rules.quickStopGraceMinutes}m) — Duaa skipped"
                    } else {
                        "توقف سريع (< ${rules.quickStopGraceMinutes} د) — لم يُعد الدعاء"
                    }
                    RulesStore.appendLog("${timeNow()} · $skipMsg")
                } else if (!rules.playOncePerTrip || !duaaPlayedThisTrip) {
                    playDuaaNow(
                        if (isEn) "Auto-playing Travel Duaa" else "تشغيل دعاء السفر تلقائياً",
                        isAutoTripTrigger = true
                    )
                }
            }
        }

        RulesStore.updateSnapshot {
            it.copy(
                signals = currentSignals,
                state = result.state,
                reason = result.reason,
                duaaState = duaaState,
                duaaPlayedThisTrip = duaaPlayedThisTrip,
                duaaPositionMs = duaaPlayer.currentPositionMs(),
                duaaDurationMs = duaaPlayer.durationMs(),
                withinQuickStopGrace = withinQuickStop,
                serviceRunning = true
            )
        }
    }

    private fun isWithinQuickStopGrace(rules: EngineRules, nowMs: Long): Boolean {
        if (rules.quickStopGraceMinutes <= 0) return false
        val lastAt = RulesStore.lastDuaaPlayedAtMs
        if (lastAt <= 0L) return false
        return (nowMs - lastAt) < rules.quickStopGraceMinutes * 60_000L
    }

    private fun playDuaaNow(logMessage: String, isAutoTripTrigger: Boolean) {
        val rules = RulesStore.rules.value
        val isEn = rules.language == AppLanguage.ENGLISH
        val volumePercent = when {
            rules.nightQuietMode && isCurrentTimeNight() -> rules.nightVolumePercent
            rules.ensureAudibleVolume -> rules.targetVolumePercent
            else -> null
        }

        RulesStore.appendLog("${timeNow()} · $logMessage")
        duaaPlayer.play(
            customAudioUri = rules.customAudioUri,
            volumePercent = volumePercent,
            onStarted = {
                duaaState = DuaaPlaybackState.PLAYING
                duaaPlayedThisTrip = true
                if (isAutoTripTrigger) {
                    RulesStore.recordDuaaPlayed(this, System.currentTimeMillis())
                }
                updateNotification(
                    if (isEn) "Reciting Travel Duaa..." else "جاري تشغيل دعاء السفر..."
                )
            },
            onCompleted = {
                if (duaaState == DuaaPlaybackState.PLAYING) {
                    duaaState = DuaaPlaybackState.COMPLETED
                    updateNotification(previousEngineState.label(isEnglish()))
                }
            },
            onInterrupted = {
                duaaState = DuaaPlaybackState.INTERRUPTED_BY_CALL
                duaaPlayedThisTrip = false
                updateNotification(
                    if (isEnglish()) "Duaa paused for active call" else "توقف الدعاء لوجود مكالمة"
                )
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
        if (!hasFine) return

        val request = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 1500L)
            .setMinUpdateIntervalMillis(1000L)
            .build()
        fusedLocationClient.requestLocationUpdates(
            request,
            locationCallback,
            Looper.getMainLooper()
        )
        locationActive = true
    }

    private fun stopLocationUpdates() {
        if (!locationActive) return
        fusedLocationClient.removeLocationUpdates(locationCallback)
        locationActive = false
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
            ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, serviceTypes)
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
            .addAction(0, if (isEn) "Stop Duaa" else "إيقاف الدعاء", stopDuaaIntent)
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
        duaaPlayer.stop()
        stopLocationUpdates()
        monitorLoopJob?.cancel()
        serviceScope.cancel()
        try {
            unregisterReceiver(btReceiver)
        } catch (_: IllegalArgumentException) {
            // Ignore if already unregistered
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
