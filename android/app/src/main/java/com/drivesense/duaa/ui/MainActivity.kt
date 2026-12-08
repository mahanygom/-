package com.drivesense.duaa.ui

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothManager
import android.content.ClipData
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Looper
import android.os.PowerManager
import android.provider.OpenableColumns
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.drivesense.duaa.R
import java.io.File
import com.drivesense.duaa.data.RulesStore
import com.drivesense.duaa.model.ActiveAudioTrack
import com.drivesense.duaa.model.AppLanguage
import com.drivesense.duaa.model.DriveSnapshot
import com.drivesense.duaa.model.DuaaPlaybackState
import com.drivesense.duaa.model.EngineRules
import com.drivesense.duaa.model.EngineState
import com.drivesense.duaa.model.MediaConflictPolicy
import com.drivesense.duaa.model.PairedCarDevice
import com.drivesense.duaa.model.UserOverride
import com.drivesense.duaa.service.CarMonitorService
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

private val EmeraldBg = Color(0xFF041510)
private val EmeraldBgMid = Color(0xFF08261D)
private val EmeraldSurface = Color(0xFF072018)
private val EmeraldSurfaceElevated = Color(0xFF0C2E23)
private val EmeraldNavBg = Color(0xFF03110D)
private val EmeraldBorder = Color(0xFF1A4335)
private val SacredGold = Color(0xFFD4AF37)
private val SacredGoldLight = Color(0xFFF7E3A3)
private val SacredGoldMid = Color(0xFFE5C158)
private val SacredGoldDeep = Color(0xFFB78B31)
private val EmeraldAccent = Color(0xFF34D399)
private val CrimsonAlert = Color(0xFFF43F5E)
private val CreamText = Color(0xFFFBF0C9)
private val MintSecondary = Color(0xFFA7C9BA)
private val MintMuted = Color(0xFF6B9382)

private enum class SacredTab {
    HOME,
    CARS_AND_RULES,
    ADHKAR,
    DEDICATION
}

class MainActivity : ComponentActivity() {
    private var resumeTick by mutableIntStateOf(0)

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT)
        )
        super.onCreate(savedInstanceState)
        RulesStore.init(this)

        setContent {
            val rules by RulesStore.rules.collectAsState()
            val isEn = rules.language == AppLanguage.ENGLISH
            val colors = darkColorScheme(
                background = EmeraldBg,
                surface = EmeraldSurface,
                primary = SacredGoldMid,
                onPrimary = Color(0xFF041510),
                onBackground = CreamText,
                onSurface = CreamText
            )
            MaterialTheme(colorScheme = colors) {
                CompositionLocalProvider(
                    LocalLayoutDirection provides if (isEn) LayoutDirection.Ltr else LayoutDirection.Rtl
                ) {
                    EmeraldSacredApp(resumeTick = resumeTick)
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        resumeTick += 1
        if (RulesStore.snapshot.value.serviceRunning) {
            sendServiceAction(this, CarMonitorService.ACTION_UI_FOREGROUND)
        }
    }

    override fun onPause() {
        super.onPause()
        if (RulesStore.snapshot.value.serviceRunning) {
            sendServiceAction(this, CarMonitorService.ACTION_UI_BACKGROUND)
        }
    }
}

@Composable
private fun EmeraldSacredApp(resumeTick: Int) {
    val context = LocalContext.current
    val rules by RulesStore.rules.collectAsState()
    val snapshot by RulesStore.snapshot.collectAsState()
    val isEn = rules.language == AppLanguage.ENGLISH

    var currentTab by remember { mutableStateOf(SacredTab.HOME) }
    var pairedDevices by remember { mutableStateOf(loadPairedDevices(context)) }
    var missingPermissions by remember { mutableStateOf(checkMissingPermissions(context)) }

    LaunchedEffect(resumeTick) {
        missingPermissions = checkMissingPermissions(context)
        pairedDevices = loadPairedDevices(context)
    }

    // Keep live GPS speed active while app UI is open, even if background monitor is paused
    val hasAnyLocation = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.ACCESS_FINE_LOCATION
    ) == PackageManager.PERMISSION_GRANTED || ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.ACCESS_COARSE_LOCATION
    ) == PackageManager.PERMISSION_GRANTED

    DisposableEffect(snapshot.serviceRunning, hasAnyLocation, resumeTick) {
        if (snapshot.serviceRunning) {
            sendServiceAction(context, CarMonitorService.ACTION_UI_FOREGROUND)
            onDispose { }
        } else if (!hasAnyLocation) {
            onDispose { }
        } else {
            val client = LocationServices.getFusedLocationProviderClient(context)
            var prevLoc: Location? = null
            val callback = object : LocationCallback() {
                override fun onLocationResult(result: LocationResult) {
                    val loc = result.lastLocation ?: return
                    val rawKmh = when {
                        loc.hasSpeed() && loc.speed >= 0f -> loc.speed * 3.6f
                        prevLoc != null -> {
                            val dt = (loc.time - prevLoc!!.time) / 1000f
                            val dist = prevLoc!!.distanceTo(loc)
                            if (dt in 0.5f..12f && loc.accuracy <= 40f && dist >= 2.5f) {
                                (dist / dt) * 3.6f
                            } else {
                                0f
                            }
                        }
                        else -> 0f
                    }
                    prevLoc = loc
                    val kmh = rawKmh.coerceIn(0f, 220f).let { if (it < 1.8f) 0f else it }
                    RulesStore.updateSnapshot { snap ->
                        snap.copy(signals = snap.signals.copy(speedKmh = kmh))
                    }
                }
            }
            startUiLocationUpdates(client, callback)
            onDispose {
                client.removeLocationUpdates(callback)
            }
        }
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) {
        missingPermissions = checkMissingPermissions(context)
        pairedDevices = loadPairedDevices(context)
        if (missingPermissions.isEmpty()) {
            sendServiceAction(context, CarMonitorService.ACTION_START)
        }
    }

    val audioPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            runCatching {
                context.contentResolver.takePersistableUriPermission(
                    uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            }
            val label = resolveFileName(context, uri)
                ?: if (isEn) "Custom Audio File" else "ملف صوتي مخصص"
            RulesStore.updateRules(context) {
                it.copy(customAudioUri = uri.toString(), customAudioLabel = label)
            }
        }
    }

    Scaffold(
        containerColor = EmeraldBg,
        topBar = {
            EmeraldTopBar(
                isEn = isEn,
                onToggleLanguage = { nextEn ->
                    val nextLang = if (nextEn) AppLanguage.ENGLISH else AppLanguage.ARABIC
                    RulesStore.updateRules(context) { it.copy(language = nextLang) }
                    if (snapshot.serviceRunning) {
                        sendServiceAction(context, CarMonitorService.ACTION_REFRESH_LANG)
                    }
                }
            )
        },
        bottomBar = {
            EmeraldBottomNav(
                isEn = isEn,
                currentTab = currentTab,
                serviceActive = snapshot.serviceRunning,
                onSelectTab = { currentTab = it }
            )
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(EmeraldBg, EmeraldBgMid, EmeraldBg)
                    )
                )
                .padding(innerPadding)
        ) {
            when (currentTab) {
                SacredTab.HOME -> EmeraldHomeScreen(
                    isEn = isEn,
                    rules = rules,
                    snapshot = snapshot,
                    missingPermissions = missingPermissions,
                    onRequestPermissions = {
                        permissionLauncher.launch(missingPermissions.toTypedArray())
                    },
                    onToggleService = {
                        if (snapshot.serviceRunning) {
                            sendServiceAction(context, CarMonitorService.ACTION_STOP)
                        } else if (missingPermissions.isNotEmpty()) {
                            permissionLauncher.launch(missingPermissions.toTypedArray())
                        } else {
                            sendServiceAction(context, CarMonitorService.ACTION_START)
                        }
                    },
                    onToggleDuaa = {
                        val action = if (snapshot.duaaState == DuaaPlaybackState.PLAYING) {
                            CarMonitorService.ACTION_STOP_DUAA
                        } else {
                            CarMonitorService.ACTION_TEST_DUAA
                        }
                        sendServiceAction(context, action)
                    },
                    onTogglePassenger = {
                        sendServiceAction(context, CarMonitorService.ACTION_TOGGLE_PASSENGER)
                    },
                    onPickAudio = { audioPickerLauncher.launch(arrayOf("audio/*")) },
                    onRestoreDefaultAudio = {
                        RulesStore.updateRules(context) {
                            it.copy(customAudioUri = null, customAudioLabel = null)
                        }
                    },
                    onOpenCarsTab = { currentTab = SacredTab.CARS_AND_RULES },
                    onOpenDedicationTab = { currentTab = SacredTab.DEDICATION }
                )

                SacredTab.CARS_AND_RULES -> CarsAndRulesScreen(
                    isEn = isEn,
                    rules = rules,
                    snapshot = snapshot,
                    pairedDevices = pairedDevices,
                    onRefreshDevices = {
                        missingPermissions = checkMissingPermissions(context)
                        pairedDevices = loadPairedDevices(context)
                    },
                    onToggleCar = { device ->
                        RulesStore.updateRules(context) { curr ->
                            val selected = curr.savedCarMacs.any {
                                it.equals(device.macAddress, ignoreCase = true)
                            }
                            val nextMacs = curr.savedCarMacs.toMutableSet()
                            val nextNames = curr.savedCarNames.toMutableMap()
                            if (selected) {
                                nextMacs.removeAll { it.equals(device.macAddress, ignoreCase = true) }
                                nextNames.remove(device.macAddress)
                            } else {
                                nextMacs.add(device.macAddress)
                                nextNames[device.macAddress] = device.name
                            }
                            curr.copy(savedCarMacs = nextMacs, savedCarNames = nextNames)
                        }
                    },
                    onUpdateRules = { transform -> RulesStore.updateRules(context, transform) },
                    onClearLogs = { RulesStore.clearLogs(context) }
                )

                SacredTab.ADHKAR -> AdhkarAndTasbeehScreen(
                    isEn = isEn,
                    snapshot = snapshot,
                    onPlaySabah = { sendServiceAction(context, CarMonitorService.ACTION_PLAY_SABAH) },
                    onPlayMasaa = { sendServiceAction(context, CarMonitorService.ACTION_PLAY_MASAA) },
                    onPlayRiding = { sendServiceAction(context, CarMonitorService.ACTION_PLAY_RIDING) },
                    onStopAudio = { sendServiceAction(context, CarMonitorService.ACTION_STOP_DUAA) },
                    onIncrementTasbeeh = { RulesStore.incrementTasbeeh(context) },
                    onResetTasbeeh = { RulesStore.resetTasbeeh(context) }
                )

                SacredTab.DEDICATION -> DedicationScreen(
                    isEn = isEn,
                    snapshot = snapshot,
                    missingPermissions = missingPermissions,
                    isBatteryExempt = isIgnoringBatteryOptimizations(context),
                    onRequestPermissions = {
                        permissionLauncher.launch(missingPermissions.toTypedArray())
                    },
                    onRequestBatteryExemption = {
                        requestIgnoreBatteryOptimization(context)
                    },
                    onShareApp = {
                        shareSadaqahApp(context, isEn)
                    },
                    onShareGuide = {
                        shareFeaturesGuide(context, isEn)
                    },
                    onDialDeveloper = {
                        val dialIntent = Intent(Intent.ACTION_DIAL).apply {
                            data = Uri.parse("tel:01011188337")
                        }
                        runCatching { context.startActivity(dialIntent) }
                    }
                )
            }
        }
    }
}

@Composable
private fun EmeraldTopBar(
    isEn: Boolean,
    onToggleLanguage: (Boolean) -> Unit
) {
    Surface(
        color = EmeraldBg,
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 18.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Surface(
                shape = CircleShape,
                color = EmeraldSurface,
                border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.55f))
            ) {
                Image(
                    painter = painterResource(id = R.drawable.app_logo_horizon),
                    contentDescription = "Duaa AlSafar Logo",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(40.dp)
                        .clip(CircleShape)
                )
            }

            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .weight(1f)
                    .padding(horizontal = 8.dp)
            ) {
                Text(
                    text = if (isEn) "TRAVEL DUAA" else "دعاء السفر الذكي",
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold,
                    color = SacredGoldLight,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = if (isEn) "Sheikh Mishary Rashid Alafasy" else "بصوت الشيخ مشاري راشد العفاسي",
                    fontSize = 10.sp,
                    color = MintSecondary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(20.dp))
                        .background(EmeraldSurface)
                        .border(1.dp, SacredGold.copy(alpha = 0.45f), RoundedCornerShape(20.dp))
                        .padding(3.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    GoldLangChip(
                        label = "AR",
                        selected = !isEn,
                        onClick = { onToggleLanguage(false) }
                    )
                    GoldLangChip(
                        label = "EN",
                        selected = isEn,
                        onClick = { onToggleLanguage(true) }
                    )
                }
            }
        }
    }
}

@Composable
private fun GoldLangChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(16.dp))
            .background(if (selected) SacredGoldMid else Color.Transparent)
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 5.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = label,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            color = if (selected) EmeraldBg else SacredGoldLight
        )
    }
}

@Composable
private fun EmeraldBottomNav(
    isEn: Boolean,
    currentTab: SacredTab,
    serviceActive: Boolean,
    onSelectTab: (SacredTab) -> Unit
) {
    Surface(
        color = EmeraldNavBg,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
        ) {
            HorizontalDivider(color = SacredGold.copy(alpha = 0.25f), thickness = 1.dp)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceEvenly,
                verticalAlignment = Alignment.CenterVertically
            ) {
                SacredNavItem(
                    label = if (isEn) "Home" else "الرئيسية",
                    subLabel = if (serviceActive) {
                        if (isEn) "Active" else "نشط"
                    } else null,
                    selected = currentTab == SacredTab.HOME,
                    onClick = { onSelectTab(SacredTab.HOME) },
                    modifier = Modifier.weight(1f)
                ) { color ->
                    NavHomeIcon(color = color)
                }

                SacredNavItem(
                    label = if (isEn) "Cars" else "السيارات",
                    subLabel = null,
                    selected = currentTab == SacredTab.CARS_AND_RULES,
                    onClick = { onSelectTab(SacredTab.CARS_AND_RULES) },
                    modifier = Modifier.weight(1f)
                ) { color ->
                    NavBookIcon(color = color)
                }

                SacredNavItem(
                    label = if (isEn) "Adhkar" else "الأذكار",
                    subLabel = null,
                    selected = currentTab == SacredTab.ADHKAR,
                    onClick = { onSelectTab(SacredTab.ADHKAR) },
                    modifier = Modifier.weight(1f)
                ) { color ->
                    NavTasbeehIcon(color = color)
                }

                SacredNavItem(
                    label = if (isEn) "Sadaqah" else "الصدقة",
                    subLabel = null,
                    selected = currentTab == SacredTab.DEDICATION,
                    onClick = { onSelectTab(SacredTab.DEDICATION) },
                    modifier = Modifier.weight(1f)
                ) { color ->
                    NavPersonIcon(color = color)
                }
            }
        }
    }
}

@Composable
private fun SacredNavItem(
    label: String,
    subLabel: String?,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    iconContent: @Composable (Color) -> Unit
) {
    val activeColor = SacredGoldMid
    val contentColor = if (selected) activeColor else MintSecondary
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
        Box(
            modifier = Modifier
                .width(28.dp)
                .height(2.5.dp)
                .clip(RoundedCornerShape(2.dp))
                .background(if (selected) activeColor else Color.Transparent)
        )
        iconContent(contentColor)
        Text(
            text = label,
            fontSize = 11.sp,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
            color = contentColor,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        if (subLabel != null) {
            Text(
                text = subLabel,
                fontSize = 9.sp,
                color = if (selected) EmeraldAccent else MintMuted,
                maxLines = 1
            )
        }
    }
}

@Composable
private fun EmeraldHomeScreen(
    isEn: Boolean,
    rules: EngineRules,
    snapshot: DriveSnapshot,
    missingPermissions: List<String>,
    onRequestPermissions: () -> Unit,
    onToggleService: () -> Unit,
    onToggleDuaa: () -> Unit,
    onTogglePassenger: () -> Unit,
    onPickAudio: () -> Unit,
    onRestoreDefaultAudio: () -> Unit,
    onOpenCarsTab: () -> Unit,
    onOpenDedicationTab: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        // Permissions Alert Banner (Full Width)
        if (missingPermissions.isNotEmpty()) {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                color = EmeraldSurfaceElevated,
                border = BorderStroke(1.dp, SacredGoldMid)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = if (isEn) {
                            "Background Permissions Required"
                        } else {
                            "أذونات مطلوبة للعمل التلقائي بالخلفية"
                        },
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        color = SacredGoldLight
                    )
                    Text(
                        text = if (isEn) {
                            "Bluetooth, Location, and Notifications are needed so Travel Duaa plays automatically in your car."
                        } else {
                            "نحتاج إذن البلوتوث والموقع والإشعارات لاكتشاف ركوبك سيارتك وتشغيل دعاء السفر تلقائياً."
                        },
                        fontSize = 12.sp,
                        lineHeight = 18.sp,
                        color = MintSecondary
                    )
                    Button(
                        onClick = onRequestPermissions,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = SacredGoldMid)
                    ) {
                        Text(
                            text = if (isEn) "Grant Permissions & Activate" else "منح الأذونات وتشغيل المراقب",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            color = EmeraldBg
                        )
                    }
                }
            }
        }

        // Sleek Top Live Speed Strip (clearer & positioned higher up, matching Emerald & Gold theme)
        SacredLiveSpeedBar(
            isEn = isEn,
            speedKmh = snapshot.signals.speedKmh,
            stateLabel = snapshot.state.label(isEn),
            hasLocationPermission = !missingPermissions.contains(Manifest.permission.ACCESS_FINE_LOCATION)
        )

        // Sacred Ornamental Gold-Framed Travel Duaa Card
        SacredDuaaFrameCard(
            isEn = isEn,
            rules = rules,
            snapshot = snapshot,
            onToggleDuaa = onToggleDuaa,
            onPickAudio = onPickAudio,
            onRestoreDefaultAudio = onRestoreDefaultAudio
        )

        // Two-Column Emerald & Gold Status Telemetry Cards
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            val monitorActive = snapshot.serviceRunning
            SacredTelemetryCard(
                modifier = Modifier.weight(1f),
                title = if (isEn) "Bluetooth & Monitor" else "السيارة والمراقب",
                headline = snapshot.signals.connectedDeviceName ?: if (rules.savedCarMacs.isEmpty()) {
                    if (isEn) "Tap to select car" else "لم تختر سيارتك"
                } else {
                    if (isEn) "${rules.savedCarMacs.size} Cars Saved" else "${rules.savedCarMacs.size} سيارة مسجلة"
                },
                subDetail = if (rules.triggerOnBluetoothImmediately) {
                    if (isEn) "Instant Bluetooth trigger" else "تشغيل فوري بالبلوتوث"
                } else {
                    if (isEn) "Triggers at ${rules.speedThresholdKmh}+ km/h"
                    else "التفعيل عند ${rules.speedThresholdKmh} كم/س"
                },
                footerLabel = if (monitorActive) {
                    if (isEn) "MONITOR ACTIVE" else "المراقب يعمل الآن"
                } else {
                    if (isEn) "START MONITOR" else "تشغيل المراقب"
                },
                onCardClick = onOpenCarsTab,
                onFooterClick = onToggleService
            )

            val passengerActive = snapshot.signals.userOverride == UserOverride.PASSENGER
            SacredTelemetryCard(
                modifier = Modifier.weight(1f),
                title = if (isEn) "Call Protection" else "حماية المكالمات",
                headline = when {
                    snapshot.signals.onCall -> if (isEn) "Active Call" else "مكالمة نشطة"
                    passengerActive -> if (isEn) "Passenger Paused" else "وضع الراكب"
                    else -> if (isEn) "ACTIVE · Guarded" else "نشط · حماية تامة"
                },
                subDetail = snapshot.state.label(isEn),
                footerLabel = if (passengerActive) {
                    if (isEn) "RESUME DRIVER" else "إلغاء وضع الراكب"
                } else {
                    if (isEn) "PASSENGER MODE" else "أنا راكب الآن"
                },
                onCardClick = onTogglePassenger,
                onFooterClick = onTogglePassenger
            )
        }

        // Sadaqah Jariyah Dedication Card (Home)
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .clickable(onClick = onOpenDedicationTab),
            shape = RoundedCornerShape(16.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.45f))
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(3.dp)
                ) {
                    Text(
                        text = if (isEn) {
                            "Sadaqah Jariyah • Gaber Mohamed Mehany"
                        } else {
                            "صدقة جارية على روح والدي: جابر محمد مهني"
                        },
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = SacredGoldLight,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = if (isEn) {
                            "Kindly keep him in your prayers for mercy and forgiveness"
                        } else {
                            "فضلاً وليس أمراً الدعاء له بالرحمة والمغفرة"
                        },
                        fontSize = 11.sp,
                        color = MintSecondary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Spacer(modifier = Modifier.width(10.dp))
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        text = if (isEn) "Trips: ${snapshot.totalDuaaPlaysCount}" else "رحلات الذكر: ${snapshot.totalDuaaPlaysCount}",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = SacredGoldLight
                    )
                    Text(
                        text = if (isEn) "Share & Info" else "مشاركة / إهداء",
                        fontSize = 10.sp,
                        color = SacredGoldMid
                    )
                }
            }
        }
    }
}

@Composable
private fun SacredDuaaFrameCard(
    isEn: Boolean,
    rules: EngineRules,
    snapshot: DriveSnapshot,
    onToggleDuaa: () -> Unit,
    onPickAudio: () -> Unit,
    onRestoreDefaultAudio: () -> Unit
) {
    var showFullDuaa by remember { mutableStateOf(false) }
    val isPlaying = snapshot.duaaState == DuaaPlaybackState.PLAYING
    val reciterLabel = rules.customAudioLabel ?: if (isEn) {
        "Sheikh Mishary Rashid Alafasy"
    } else {
        "الشيخ مشاري راشد العفاسي"
    }

    val durationMs = if (snapshot.duaaDurationMs > 0L) snapshot.duaaDurationMs else 93_000L
    val positionMs = snapshot.duaaPositionMs.coerceIn(0L, durationMs)
    val progress = if (isPlaying && durationMs > 0L) {
        (positionMs.toFloat() / durationMs.toFloat()).coerceIn(0.04f, 1f)
    } else if (snapshot.duaaState == DuaaPlaybackState.COMPLETED) {
        1f
    } else {
        0.04f
    }

    val infiniteTransition = rememberInfiniteTransition(label = "sacredWave")
    val wavePhase by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = (2f * PI).toFloat(),
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "sacredPhase"
    )

    // Outer Ornate Gold Frame with Islamic Pointed Arch & Diamond Lattice Border
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(22.dp),
        color = EmeraldSurface,
        border = BorderStroke(1.5.dp, SacredGold.copy(alpha = 0.72f))
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(Color(0xFF0A2720), Color(0xFF071D17))
                    )
                )
        ) {
            // Islamic Diamond Lattice & Pointed Arch Gold Frame
            Canvas(modifier = Modifier.matchParentSize()) {
                val outerPad = 8.dp.toPx()
                val innerPad = 18.dp.toPx()
                val w = size.width
                val h = size.height
                val gold = SacredGoldMid.copy(alpha = 0.55f)
                val goldBright = SacredGoldLight.copy(alpha = 0.72f)

                // Outer frame hairline
                drawRoundRect(
                    color = gold,
                    topLeft = Offset(outerPad, outerPad),
                    size = Size(w - outerPad * 2f, h - outerPad * 2f),
                    cornerRadius = CornerRadius(14.dp.toPx(), 14.dp.toPx()),
                    style = Stroke(width = 1.dp.toPx())
                )

                // Diamond lattice motifs along top & bottom border strip
                val step = 14.dp.toPx()
                var xPos = outerPad + 10.dp.toPx()
                while (xPos < w - outerPad - 10.dp.toPx()) {
                    val topCy = outerPad + 5.dp.toPx()
                    val botCy = h - outerPad - 5.dp.toPx()
                    val r = 3.dp.toPx()
                    val topDiamond = Path().apply {
                        moveTo(xPos, topCy - r)
                        lineTo(xPos + r, topCy)
                        lineTo(xPos, topCy + r)
                        lineTo(xPos - r, topCy)
                        close()
                    }
                    val botDiamond = Path().apply {
                        moveTo(xPos, botCy - r)
                        lineTo(xPos + r, botCy)
                        lineTo(xPos, botCy + r)
                        lineTo(xPos - r, botCy)
                        close()
                    }
                    drawPath(topDiamond, color = gold, style = Stroke(width = 0.8.dp.toPx()))
                    drawPath(botDiamond, color = gold, style = Stroke(width = 0.8.dp.toPx()))
                    xPos += step
                }

                // Pointed Islamic Arch Inner Frame
                val archPeakY = innerPad
                val archShoulderY = innerPad + 18.dp.toPx()
                val botShoulderY = h - innerPad - 14.dp.toPx()
                val botPeakY = h - innerPad + 2.dp.toPx()
                val archPath = Path().apply {
                    moveTo(innerPad, archShoulderY)
                    lineTo(w / 2f, archPeakY)
                    lineTo(w - innerPad, archShoulderY)
                    lineTo(w - innerPad, botShoulderY)
                    lineTo(w / 2f, botPeakY)
                    lineTo(innerPad, botShoulderY)
                    close()
                }
                drawPath(
                    path = archPath,
                    color = goldBright,
                    style = Stroke(width = 1.4.dp.toPx(), join = StrokeJoin.Round)
                )
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp, vertical = 28.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = if (isEn) "TRAVEL DUAA IN CAR" else "الحِصْنُ وَالأَمَانُ فِي السَّفَرِ",
                    fontSize = 10.sp,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = 1.6.sp,
                    color = SacredGoldMid,
                    textAlign = TextAlign.Center
                )

                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    Text(
                        text = if (isPlaying) {
                            snapshot.activeAudioTrack.label(isEn)
                        } else if (rules.shortTripRidingOnly) {
                            if (isEn) "Riding Duaa in Car" else "دُعَاءُ الرُّكُوبِ فِي السَّيَّارَةِ"
                        } else {
                            "دُعَاءُ السَّفَرِ فِي السَّيَّارَةِ"
                        },
                        fontSize = 21.sp,
                        fontWeight = FontWeight.Bold,
                        color = SacredGoldLight,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                Text(
                    text = reciterLabel,
                    fontSize = 11.sp,
                    color = MintSecondary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )

                // Golden Islamic Audio Waveform (LTR for consistent timeline)
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Canvas(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(38.dp)
                        ) {
                            val barCount = 48
                            val step = size.width / barCount
                            val barWidth = (step * 0.44f).coerceAtLeast(2.dp.toPx())
                            val centerY = size.height / 2f

                            for (i in 0 until barCount) {
                                val normX = i.toFloat() / (barCount - 1).toFloat()
                                val envelope = 0.24f +
                                    0.76f * abs(sin(normX * PI * 5.0 + 0.4)).toFloat() *
                                    (0.65f + 0.35f * sin(normX * PI).toFloat())
                                val pulse = if (isPlaying) {
                                    0.72f + 0.28f * sin(wavePhase + i * 0.45f)
                                } else {
                                    0.88f
                                }
                                val halfHeight = (size.height * 0.45f) * envelope * pulse
                                val isLit = normX <= progress || isPlaying
                                val barColor = if (isLit) {
                                    if (i % 2 == 0) SacredGoldLight else SacredGoldMid
                                } else {
                                    Color(0xFF4B6C5E)
                                }
                                val x = i * step + (step - barWidth) / 2f
                                drawRoundRect(
                                    color = barColor,
                                    topLeft = Offset(x, centerY - halfHeight),
                                    size = Size(barWidth, halfHeight * 2f),
                                    cornerRadius = CornerRadius(barWidth / 2f, barWidth / 2f)
                                )
                            }
                        }

                        // Progress bar + playhead
                        Canvas(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(10.dp)
                        ) {
                            val y = size.height / 2f
                            drawLine(
                                color = Color(0xFF24473B),
                                start = Offset(0f, y),
                                end = Offset(size.width, y),
                                strokeWidth = 3.dp.toPx(),
                                cap = StrokeCap.Round
                            )
                            val fillX = (size.width * progress).coerceIn(6.dp.toPx(), size.width - 6.dp.toPx())
                            drawLine(
                                brush = Brush.horizontalGradient(listOf(SacredGoldDeep, SacredGoldLight)),
                                start = Offset(0f, y),
                                end = Offset(fillX, y),
                                strokeWidth = 3.dp.toPx(),
                                cap = StrokeCap.Round
                            )
                            drawCircle(
                                color = SacredGoldLight,
                                radius = 5.dp.toPx(),
                                center = Offset(fillX, y)
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = formatMillis(positionMs),
                                fontSize = 11.sp,
                                color = SacredGoldLight
                            )
                            Text(
                                text = formatMillis(durationMs),
                                fontSize = 11.sp,
                                color = SacredGoldLight
                            )
                        }
                    }
                }

                // Controls Row: Custom Audio · Metallic Gold Play/Pause · Status
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    if (rules.customAudioUri != null) {
                        TextButton(
                            onClick = onRestoreDefaultAudio,
                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp)
                        ) {
                            Text(
                                text = if (isEn) "Use Alafasy" else "صوت العفاسي",
                                fontSize = 11.sp,
                                color = SacredGoldLight
                            )
                        }
                    } else {
                        TextButton(
                            onClick = onPickAudio,
                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp)
                        ) {
                            Text(
                                text = if (isEn) "Custom Audio" else "تغيير الصوت",
                                fontSize = 11.sp,
                                color = MintSecondary
                            )
                        }
                    }

                    // Signature Metallic Gold Play/Pause Circle
                    Box(
                        modifier = Modifier
                            .size(54.dp)
                            .clip(CircleShape)
                            .background(
                                Brush.verticalGradient(
                                    colors = listOf(SacredGoldLight, SacredGoldMid, SacredGoldDeep)
                                )
                            )
                            .clickable(onClick = onToggleDuaa),
                        contentAlignment = Alignment.Center
                    ) {
                        if (isPlaying) {
                            PauseGlyph(color = EmeraldBg)
                        } else {
                            PlayGlyph(color = EmeraldBg)
                        }
                    }

                    Text(
                        text = if (isPlaying) {
                            if (isEn) "Playing" else "يُتلى الآن"
                        } else if (snapshot.duaaState == DuaaPlaybackState.INTERRUPTED_BY_CALL) {
                            if (isEn) "Call Pause" else "توقف لمكالمة"
                        } else {
                            if (isEn) "Protected" else "جاهز"
                        },
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = if (isPlaying) EmeraldAccent else SacredGoldMid,
                        modifier = Modifier.padding(horizontal = 8.dp)
                    )
                }

                HorizontalDivider(color = SacredGold.copy(alpha = 0.25f))

                Text(
                    text = if (isEn) "DUAA: PROTECTION & SAFETY" else "ذِكْرُ الرُّكُوبِ وَالسَّفَرِ",
                    fontSize = 10.sp,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = 1.4.sp,
                    color = SacredGoldMid
                )

                // Compact Ayah Summary + Optional Full Duaa Expand
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    Text(
                        text = if (showFullDuaa) {
                            "«${stringResource(R.string.duaa_safar_text)}»"
                        } else {
                            "«سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ...»"
                        },
                        fontSize = 15.sp,
                        lineHeight = 24.sp,
                        fontWeight = FontWeight.Medium,
                        color = CreamText,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                TextButton(
                    onClick = { showFullDuaa = !showFullDuaa },
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 2.dp)
                ) {
                    Text(
                        text = if (showFullDuaa) {
                            if (isEn) "Collapse Text" else "اختصار النص"
                        } else {
                            if (isEn) "Read Full Duaa" else "قراءة الدعاء كاملاً"
                        },
                        fontSize = 11.sp,
                        color = SacredGoldLight
                    )
                }
            }
        }
    }
}

@Composable
private fun SacredLiveSpeedBar(
    isEn: Boolean,
    speedKmh: Float,
    stateLabel: String,
    hasLocationPermission: Boolean
) {
    val speedInt = speedKmh.roundToInt().coerceAtLeast(0)
    val isMoving = speedInt >= 3
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = EmeraldSurface,
        border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.55f))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.weight(1f)
            ) {
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(EmeraldSurfaceElevated)
                        .border(1.dp, SacredGold.copy(alpha = 0.45f), RoundedCornerShape(10.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    Canvas(modifier = Modifier.size(22.dp)) {
                        val w = size.width
                        val h = size.height
                        drawArc(
                            color = SacredGoldMid,
                            startAngle = 150f,
                            sweepAngle = 240f,
                            useCenter = false,
                            topLeft = Offset(w * 0.1f, h * 0.12f),
                            size = Size(w * 0.8f, h * 0.8f),
                            style = Stroke(width = 2.dp.toPx(), cap = StrokeCap.Round)
                        )
                        val ratio = (speedKmh / 120f).coerceIn(0f, 1f)
                        val angleRad = Math.toRadians((150f + 240f * ratio).toDouble())
                        val cx = w * 0.5f
                        val cy = h * 0.52f
                        val len = w * 0.28f
                        drawLine(
                            color = if (isMoving) EmeraldAccent else SacredGoldLight,
                            start = Offset(cx, cy),
                            end = Offset(
                                cx + (cos(angleRad) * len).toFloat(),
                                cy + (sin(angleRad) * len).toFloat()
                            ),
                            strokeWidth = 2.dp.toPx(),
                            cap = StrokeCap.Round
                        )
                        drawCircle(
                            color = SacredGoldLight,
                            radius = 2.dp.toPx(),
                            center = Offset(cx, cy)
                        )
                    }
                }
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(7.dp)
                                .clip(CircleShape)
                                .background(
                                    when {
                                        !hasLocationPermission -> CrimsonAlert
                                        isMoving -> EmeraldAccent
                                        else -> SacredGoldMid
                                    }
                                )
                        )
                        Text(
                            text = if (isEn) "Live Speed" else "السرعة الحالية",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            color = SacredGoldLight,
                            maxLines = 1
                        )
                    }
                    Text(
                        text = if (!hasLocationPermission) {
                            if (isEn) "Location permission needed" else "مطلوب إذن الموقع للسرعة"
                        } else {
                            stateLabel
                        },
                        fontSize = 11.sp,
                        color = MintSecondary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }

            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = EmeraldBg,
                    border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.45f))
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.Bottom,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            text = "$speedInt",
                            fontSize = 21.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = SacredGoldLight
                        )
                        Text(
                            text = if (isEn) "km/h" else "كم/س",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = MintSecondary,
                            modifier = Modifier.padding(bottom = 2.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SacredTelemetryCard(
    modifier: Modifier = Modifier,
    title: String,
    headline: String,
    subDetail: String,
    footerLabel: String,
    onCardClick: () -> Unit,
    onFooterClick: () -> Unit
) {
    Surface(
        modifier = modifier.height(148.dp),
        shape = RoundedCornerShape(16.dp),
        color = EmeraldSurface,
        border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.42f))
    ) {
        Column(
            modifier = Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .clickable(onClick = onCardClick)
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Text(
                    text = title,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = SacredGoldLight,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = headline,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = subDetail,
                    fontSize = 11.sp,
                    color = MintSecondary,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(
                        Brush.horizontalGradient(
                            colors = listOf(SacredGoldDeep, SacredGoldMid, SacredGoldLight)
                        )
                    )
                    .clickable(onClick = onFooterClick)
                    .padding(horizontal = 12.dp, vertical = 9.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = footerLabel,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = EmeraldBg,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

@Composable
private fun CarsAndRulesScreen(
    isEn: Boolean,
    rules: EngineRules,
    snapshot: DriveSnapshot,
    pairedDevices: List<PairedCarDevice>,
    onRefreshDevices: () -> Unit,
    onToggleCar: (PairedCarDevice) -> Unit,
    onUpdateRules: ((EngineRules) -> EngineRules) -> Unit,
    onClearLogs: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Saved Cars Card (Full Width)
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.4f))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (isEn) {
                            "Saved Cars (${rules.savedCarMacs.size})"
                        } else {
                            "سياراتك المسجلة (${rules.savedCarMacs.size})"
                        },
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = SacredGoldLight
                    )
                    TextButton(onClick = onRefreshDevices) {
                        Text(
                            text = if (isEn) "Refresh" else "تحديث",
                            fontSize = 12.sp,
                            color = SacredGoldMid
                        )
                    }
                }

                Text(
                    text = if (isEn) {
                        "Tap any paired Bluetooth device to add or remove it as your car."
                    } else {
                        "اضغط على أي جهاز بلوتوث لإضافته أو إزالته من قائمة سياراتك."
                    },
                    fontSize = 12.sp,
                    color = MintSecondary
                )

                if (pairedDevices.isEmpty()) {
                    Text(
                        text = if (isEn) {
                            "Pair your car Bluetooth in phone settings and grant Bluetooth permission."
                        } else {
                            "قم بإقران بلوتوث سيارتك في إعدادات الهاتف ثم امنح إذن البلوتوث."
                        },
                        fontSize = 13.sp,
                        color = MintMuted
                    )
                } else {
                    pairedDevices.forEach { device ->
                        val selected = rules.savedCarMacs.any {
                            it.equals(device.macAddress, ignoreCase = true)
                        }
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(
                                    if (selected) SacredGold.copy(alpha = 0.16f) else Color(0xFF051812)
                                )
                                .border(
                                    1.dp,
                                    if (selected) SacredGoldMid else EmeraldBorder,
                                    RoundedCornerShape(12.dp)
                                )
                                .clickable { onToggleCar(device) }
                                .padding(horizontal = 14.dp, vertical = 12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = device.name,
                                color = CreamText,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Medium,
                                modifier = Modifier.weight(1f),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                text = if (selected) {
                                    if (isEn) "My Car" else "سيارتي"
                                } else {
                                    if (isEn) "Add" else "إضافة"
                                },
                                color = if (selected) SacredGoldLight else MintMuted,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }

        // Smart Rules & Audio Controls Card (Full Width)
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.4f))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = if (isEn) "Smart Rules & Audio" else "القواعد الذكية والصوت",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = SacredGoldLight
                )

                Text(
                    text = if (isEn) {
                        "Driving speed threshold: ${rules.speedThresholdKmh} km/h"
                    } else {
                        "حد سرعة تأكيد القيادة: ${rules.speedThresholdKmh} كم/س"
                    },
                    fontSize = 13.sp,
                    color = CreamText
                )
                Slider(
                    value = rules.speedThresholdKmh.toFloat(),
                    onValueChange = { v ->
                        onUpdateRules { it.copy(speedThresholdKmh = v.roundToInt()) }
                    },
                    valueRange = 5f..35f,
                    colors = SliderDefaults.colors(
                        thumbColor = SacredGoldLight,
                        activeTrackColor = SacredGoldMid,
                        inactiveTrackColor = EmeraldBorder
                    )
                )

                Text(
                    text = if (isEn) {
                        "Quick-stop grace (fuel/errand): ${rules.quickStopGraceMinutes} min"
                    } else {
                        "مهلة التوقف السريع (بنزينة/مشوار): ${rules.quickStopGraceMinutes} دقيقة"
                    },
                    fontSize = 13.sp,
                    color = CreamText
                )
                Slider(
                    value = rules.quickStopGraceMinutes.toFloat(),
                    onValueChange = { v ->
                        onUpdateRules { it.copy(quickStopGraceMinutes = v.roundToInt()) }
                    },
                    valueRange = 0f..30f,
                    colors = SliderDefaults.colors(
                        thumbColor = SacredGoldLight,
                        activeTrackColor = SacredGoldMid,
                        inactiveTrackColor = EmeraldBorder
                    )
                )

                HorizontalDivider(color = EmeraldBorder)

                SacredSwitchRow(
                    label = if (isEn) {
                        "Play immediately when car Bluetooth connects (no GPS wait)"
                    } else {
                        "التشغيل فور اتصال بلوتوث السيارة (بدون انتظار سرعة)"
                    },
                    checked = rules.triggerOnBluetoothImmediately
                ) { checked ->
                    onUpdateRules { it.copy(triggerOnBluetoothImmediately = checked) }
                }

                SacredSwitchRow(
                    label = if (isEn) {
                        "Short Riding Duaa mode (for quick city trips)"
                    } else {
                        "دعاء الركوب المختصر للمشاوير السريعة"
                    },
                    checked = rules.shortTripRidingOnly
                ) { checked ->
                    onUpdateRules { it.copy(shortTripRidingOnly = checked) }
                }

                SacredSwitchRow(
                    label = if (isEn) {
                        "Auto-continue with Morning / Evening Adhkar"
                    } else {
                        "إكمال تلقائي بأذكار الصباح أو المساء بعد الدعاء"
                    },
                    checked = rules.autoPlayMorningEveningAdhkar
                ) { checked ->
                    onUpdateRules { it.copy(autoPlayMorningEveningAdhkar = checked) }
                }

                SacredSwitchRow(
                    label = if (isEn) {
                        "Auto-add Return phrase after 2+ hours"
                    } else {
                        "إضافة صيغة الرجوع تلقائياً عند العودة (بعد ساعتين)"
                    },
                    checked = rules.enableReturnDuaa
                ) { checked ->
                    onUpdateRules { it.copy(enableReturnDuaa = checked) }
                }

                SacredSwitchRow(
                    label = if (isEn) "Play once per trip" else "تشغيل مرة واحدة لكل رحلة",
                    checked = rules.playOncePerTrip
                ) { checked ->
                    onUpdateRules { it.copy(playOncePerTrip = checked) }
                }

                SacredSwitchRow(
                    label = if (isEn) {
                        "Ensure audible volume & restore afterwards"
                    } else {
                        "تأمين مستوى صوت مسموع وإرجاعه بعد الدعاء"
                    },
                    checked = rules.ensureAudibleVolume
                ) { checked ->
                    onUpdateRules { it.copy(ensureAudibleVolume = checked) }
                }

                SacredSwitchRow(
                    label = if (isEn) {
                        "Night quiet volume (12 AM – 5 AM)"
                    } else {
                        "صوت أهدى تلقائياً بالليل (12 ص - 5 ص)"
                    },
                    checked = rules.nightQuietMode
                ) { checked ->
                    onUpdateRules { it.copy(nightQuietMode = checked) }
                }

                SacredSwitchRow(
                    label = if (isEn) {
                        "Wait if Quran or other audio is playing"
                    } else {
                        "انتظار إذا كان هناك قرآن أو صوت آخر يعمل"
                    },
                    checked = rules.mediaConflictPolicy == MediaConflictPolicy.WAIT
                ) { waitEnabled ->
                    onUpdateRules {
                        it.copy(
                            mediaConflictPolicy = if (waitEnabled) {
                                MediaConflictPolicy.WAIT
                            } else {
                                MediaConflictPolicy.DUCK
                            }
                        )
                    }
                }
            }
        }

        // Offline Trip & Decision History Card (Full Width)
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.dp, EmeraldBorder)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (isEn) "Trip & Decision History" else "سجل الرحلات والقرارات",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = SacredGoldLight
                    )
                    if (snapshot.lastEventLog.isNotEmpty()) {
                        TextButton(onClick = onClearLogs) {
                            Text(
                                text = if (isEn) "Clear" else "مسح",
                                color = SacredGoldMid,
                                fontSize = 12.sp
                            )
                        }
                    }
                }

                if (snapshot.lastEventLog.isEmpty()) {
                    Text(
                        text = if (isEn) "No recorded trips yet." else "لا توجد رحلات مسجلة بعد.",
                        fontSize = 12.sp,
                        color = MintMuted
                    )
                } else {
                    snapshot.lastEventLog.take(12).forEach { logLine ->
                        Text(
                            text = logLine,
                            fontSize = 12.sp,
                            color = MintSecondary,
                            lineHeight = 18.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AdhkarAndTasbeehScreen(
    isEn: Boolean,
    snapshot: DriveSnapshot,
    onPlaySabah: () -> Unit,
    onPlayMasaa: () -> Unit,
    onPlayRiding: () -> Unit,
    onStopAudio: () -> Unit,
    onIncrementTasbeeh: () -> Unit,
    onResetTasbeeh: () -> Unit
) {
    val phrases = listOf(
        "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
        "الْحَمْدُ لِلَّهِ",
        "اللَّهُ أَكْبَرُ",
        "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ",
        "لَا إِلَهَ إِلَّا اللَّهُ"
    )
    var selectedIdx by remember { mutableIntStateOf(0) }
    val isPlaying = snapshot.duaaState == DuaaPlaybackState.PLAYING

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Audio Recitations by Sheikh Mishary Rashid Alafasy
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.2.dp, SacredGold.copy(alpha = 0.55f))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = if (isEn) {
                        "Audio Adhkar — Sheikh Mishary Alafasy"
                    } else {
                        "الأذكار الصوتية — بصوت الشيخ مشاري العفاسي"
                    },
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = SacredGoldLight
                )
                if (isPlaying) {
                    Text(
                        text = snapshot.activeAudioTrack.label(isEn),
                        fontSize = 12.sp,
                        color = EmeraldAccent,
                        fontWeight = FontWeight.SemiBold
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = onPlaySabah,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = SacredGoldMid)
                    ) {
                        Text(
                            text = if (isEn) "Morning Adhkar" else "أذكار الصباح",
                            color = EmeraldBg,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    Button(
                        onClick = onPlayMasaa,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = SacredGoldMid)
                    ) {
                        Text(
                            text = if (isEn) "Evening Adhkar" else "أذكار المساء",
                            color = EmeraldBg,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(
                        onClick = onPlayRiding,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.55f))
                    ) {
                        Text(
                            text = if (isEn) "Short Riding Duaa" else "دعاء الركوب",
                            color = SacredGoldLight,
                            fontSize = 12.sp
                        )
                    }
                    if (isPlaying) {
                        OutlinedButton(
                            onClick = onStopAudio,
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, CrimsonAlert.copy(alpha = 0.7f))
                        ) {
                            Text(
                                text = if (isEn) "Stop" else "إيقاف",
                                color = CrimsonAlert,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }

        // Electronic Tasbeeh Counter
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.45f))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (isEn) "Electronic Tasbeeh" else "السبحة الإلكترونية",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = SacredGoldLight
                    )
                    TextButton(onClick = onResetTasbeeh) {
                        Text(
                            text = if (isEn) "Reset" else "تصفير",
                            fontSize = 12.sp,
                            color = MintMuted
                        )
                    }
                }

                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    Text(
                        text = phrases[selectedIdx],
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        color = CreamText,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.clickable {
                            selectedIdx = (selectedIdx + 1) % phrases.size
                        }
                    )
                }

                Text(
                    text = if (isEn) "Tap phrase to switch • Tap circle to count" else "اضغط على الذكر للتغيير • واضغط الدائرة للتسبيح",
                    fontSize = 11.sp,
                    color = MintMuted
                )

                Box(
                    modifier = Modifier
                        .size(104.dp)
                        .clip(CircleShape)
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(SacredGoldLight, SacredGoldMid, SacredGoldDeep)
                            )
                        )
                        .clickable(onClick = onIncrementTasbeeh),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "${snapshot.tasbeehCount}",
                        fontSize = 28.sp,
                        fontWeight = FontWeight.Bold,
                        color = EmeraldBg
                    )
                }
            }
        }

        // Readable Duaa Leaving Home & Adhkar Summary
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.dp, EmeraldBorder)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = if (isEn) "Duaa Leaving Home" else "دعاء الخروج من المنزل",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                    color = SacredGoldLight
                )
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    Text(
                        text = "«بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ».",
                        fontSize = 16.sp,
                        lineHeight = 26.sp,
                        color = CreamText
                    )
                }
                HorizontalDivider(color = EmeraldBorder)
                Text(
                    text = if (isEn) "Daily Protection Adhkar" else "من أذكار الصباح والمساء",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                    color = SacredGoldLight
                )
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    Text(
                        text = "• «بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ» (٣ مرات).\n• «أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ» (٣ مرات).",
                        fontSize = 14.sp,
                        lineHeight = 24.sp,
                        color = MintSecondary
                    )
                }
            }
        }
    }
}

@Composable
private fun DedicationScreen(
    isEn: Boolean,
    snapshot: DriveSnapshot,
    missingPermissions: List<String>,
    isBatteryExempt: Boolean,
    onRequestPermissions: () -> Unit,
    onRequestBatteryExemption: () -> Unit,
    onShareApp: () -> Unit,
    onShareGuide: () -> Unit,
    onDialDeveloper: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Sadaqah Jariyah Dedication Hero Card (Full Width)
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(20.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.5.dp, SacredGold.copy(alpha = 0.65f))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(22.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Image(
                    painter = painterResource(id = R.drawable.app_logo_horizon),
                    contentDescription = "Duaa AlSafar",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(66.dp)
                        .clip(RoundedCornerShape(16.dp))
                        .border(1.dp, SacredGold.copy(alpha = 0.6f), RoundedCornerShape(16.dp))
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = if (isEn) {
                        "Ongoing Charity (Sadaqah Jariyah) for the Soul of My Late Father"
                    } else {
                        "صدقة جارية على روح المغفور له بإذن الله"
                    },
                    fontSize = 13.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = SacredGoldMid,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = if (isEn) {
                        "Gaber Mohamed Mehany"
                    } else {
                        "والدي: جابر محمد مهني"
                    },
                    fontSize = 19.sp,
                    fontWeight = FontWeight.Bold,
                    color = SacredGoldLight,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = if (isEn) {
                        "Please keep him in your prayers for mercy and forgiveness."
                    } else {
                        "فضلاً وليس أمراً الدعاء له بالرحمة والمغفرة."
                    },
                    fontSize = 13.sp,
                    color = MintSecondary,
                    textAlign = TextAlign.Center
                )

                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = EmeraldSurfaceElevated,
                    border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.35f))
                ) {
                    Text(
                        text = if (isEn) {
                            "Travel Duaa recited in your trips: ${snapshot.totalDuaaPlaysCount} times"
                        } else {
                            "تم تشغيل دعاء السفر في رحلاتك: ${snapshot.totalDuaaPlaysCount} مرة"
                        },
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = SacredGoldLight,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                    )
                }

                Button(
                    onClick = onShareApp,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = SacredGoldMid)
                ) {
                    Text(
                        text = if (isEn) {
                            "Share Installable App File (APK)"
                        } else {
                            "مشاركة ملف التطبيق للتثبيت (APK)"
                        },
                        color = EmeraldBg,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }

        // Complete App Guide & Features Card
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.45f))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = if (isEn) {
                        "About the App & All Features"
                    } else {
                        "شرح البرنامج ومميزاته — ماذا يقدم؟"
                    },
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = SacredGoldLight
                )
                Text(
                    text = appFeaturesSummaryText(isEn),
                    fontSize = 12.sp,
                    lineHeight = 20.sp,
                    color = MintSecondary
                )
                OutlinedButton(
                    onClick = onShareGuide,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.55f))
                ) {
                    Text(
                        text = if (isEn) {
                            "Share Written Features Guide"
                        } else {
                            "مشاركة شرح ومميزات البرنامج نصياً"
                        },
                        color = SacredGoldLight,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }
        }

        // Developer & Contact Card (Full Width)
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.dp, EmeraldBorder)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(
                    text = if (isEn) "Developer" else "تطوير وبرمجة",
                    fontSize = 12.sp,
                    color = MintSecondary
                )
                Text(
                    text = if (isEn) "Mohamed Gaber" else "محمد جابر",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = SacredGoldLight
                )
                OutlinedButton(
                    onClick = onDialDeveloper,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.55f))
                ) {
                    Text(
                        text = "01011188337",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = SacredGoldLight
                    )
                }
            }
        }

        // Background Monitor, Battery & Permissions Status Card (Full Width)
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            color = EmeraldSurface,
            border = BorderStroke(1.dp, EmeraldBorder)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = if (isEn) "Service, Battery & Permissions" else "حالة الخدمة والبطارية والأذونات",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = SacredGoldLight
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = if (isEn) "Background Monitor" else "مراقب الخلفية",
                        fontSize = 13.sp,
                        color = MintSecondary
                    )
                    Text(
                        text = if (snapshot.serviceRunning) {
                            if (isEn) "Running" else "يعمل"
                        } else {
                            if (isEn) "Stopped" else "متوقف"
                        },
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = if (snapshot.serviceRunning) EmeraldAccent else SacredGoldMid
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = if (isEn) "Required Permissions" else "الأذونات المطلوبة",
                        fontSize = 13.sp,
                        color = MintSecondary
                    )
                    Text(
                        text = if (missingPermissions.isEmpty()) {
                            if (isEn) "All Granted" else "مكتملة"
                        } else {
                            if (isEn) "${missingPermissions.size} Missing" else "ناقص ${missingPermissions.size}"
                        },
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = if (missingPermissions.isEmpty()) EmeraldAccent else CrimsonAlert
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = if (isEn) "Battery Exemption" else "استثناء البطارية (سامسونج)",
                        fontSize = 13.sp,
                        color = MintSecondary
                    )
                    Text(
                        text = if (isBatteryExempt) {
                            if (isEn) "Unrestricted" else "مُستثنى (ممتاز)"
                        } else {
                            if (isEn) "Restricted" else "مقيّد"
                        },
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = if (isBatteryExempt) EmeraldAccent else SacredGoldMid
                    )
                }
                if (!isBatteryExempt) {
                    OutlinedButton(
                        onClick = onRequestBatteryExemption,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.55f))
                    ) {
                        Text(
                            text = if (isEn) "Allow Unrestricted Background Battery" else "استثناء التطبيق من قيود البطارية",
                            color = SacredGoldLight,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }
                if (missingPermissions.isNotEmpty()) {
                    val missingSummary = missingPermissions.joinToString(" • ") {
                        permissionDisplayName(it, isEn)
                    }
                    Text(
                        text = if (isEn) "Missing: $missingSummary" else "الناقص: $missingSummary",
                        fontSize = 11.sp,
                        color = MintSecondary
                    )
                    Button(
                        onClick = onRequestPermissions,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = SacredGoldMid)
                    ) {
                        Text(
                            text = if (isEn) "Grant Permissions" else "منح الأذونات الآن",
                            color = EmeraldBg,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    val settingsContext = LocalContext.current
                    OutlinedButton(
                        onClick = { openAppSettings(settingsContext) },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, SacredGold.copy(alpha = 0.5f))
                    ) {
                        Text(
                            text = if (isEn) "Open App Settings" else "فتح إعدادات الأذونات",
                            color = SacredGoldLight,
                            fontSize = 12.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SacredSwitchRow(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            color = CreamText,
            fontSize = 13.sp,
            modifier = Modifier
                .weight(1f)
                .padding(end = 12.dp)
        )
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = EmeraldBg,
                checkedTrackColor = SacredGoldMid,
                uncheckedThumbColor = MintSecondary,
                uncheckedTrackColor = EmeraldBorder
            )
        )
    }
}

@Composable
private fun PlayGlyph(color: Color) {
    Canvas(modifier = Modifier.size(20.dp)) {
        val path = Path().apply {
            moveTo(size.width * 0.28f, size.height * 0.16f)
            lineTo(size.width * 0.84f, size.height * 0.50f)
            lineTo(size.width * 0.28f, size.height * 0.84f)
            close()
        }
        drawPath(path = path, color = color)
    }
}

@Composable
private fun PauseGlyph(color: Color) {
    Canvas(modifier = Modifier.size(20.dp)) {
        val barW = size.width * 0.24f
        val barH = size.height * 0.72f
        val top = size.height * 0.14f
        drawRoundRect(
            color = color,
            topLeft = Offset(size.width * 0.18f, top),
            size = Size(barW, barH),
            cornerRadius = CornerRadius(3f, 3f)
        )
        drawRoundRect(
            color = color,
            topLeft = Offset(size.width * 0.58f, top),
            size = Size(barW, barH),
            cornerRadius = CornerRadius(3f, 3f)
        )
    }
}

@Composable
private fun NavHomeIcon(color: Color) {
    Canvas(modifier = Modifier.size(20.dp)) {
        val w = size.width
        val h = size.height
        val path = Path().apply {
            moveTo(w * 0.12f, h * 0.48f)
            lineTo(w * 0.50f, h * 0.14f)
            lineTo(w * 0.88f, h * 0.48f)
            lineTo(w * 0.78f, h * 0.48f)
            lineTo(w * 0.78f, h * 0.86f)
            lineTo(w * 0.22f, h * 0.86f)
            lineTo(w * 0.22f, h * 0.48f)
            close()
        }
        drawPath(
            path = path,
            color = color,
            style = Stroke(width = 1.9.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)
        )
    }
}

@Composable
private fun NavBookIcon(color: Color) {
    Canvas(modifier = Modifier.size(20.dp)) {
        val w = size.width
        val h = size.height
        drawRoundRect(
            color = color,
            topLeft = Offset(w * 0.14f, h * 0.20f),
            size = Size(w * 0.36f, h * 0.64f),
            cornerRadius = CornerRadius(2.dp.toPx(), 2.dp.toPx()),
            style = Stroke(width = 1.8.dp.toPx())
        )
        drawRoundRect(
            color = color,
            topLeft = Offset(w * 0.50f, h * 0.20f),
            size = Size(w * 0.36f, h * 0.64f),
            cornerRadius = CornerRadius(2.dp.toPx(), 2.dp.toPx()),
            style = Stroke(width = 1.8.dp.toPx())
        )
    }
}

@Composable
private fun NavPersonIcon(color: Color) {
    Canvas(modifier = Modifier.size(20.dp)) {
        val w = size.width
        val h = size.height
        drawCircle(
            color = color,
            radius = 3.5.dp.toPx(),
            center = Offset(w * 0.50f, h * 0.32f),
            style = Stroke(width = 1.8.dp.toPx())
        )
        drawArc(
            color = color,
            startAngle = 180f,
            sweepAngle = 180f,
            useCenter = false,
            topLeft = Offset(w * 0.20f, h * 0.56f),
            size = Size(w * 0.60f, h * 0.44f),
            style = Stroke(width = 1.8.dp.toPx(), cap = StrokeCap.Round)
        )
    }
}

@Composable
private fun NavTasbeehIcon(color: Color) {
    Canvas(modifier = Modifier.size(20.dp)) {
        val w = size.width
        val h = size.height
        drawCircle(
            color = color,
            radius = w * 0.34f,
            center = Offset(w * 0.50f, h * 0.54f),
            style = Stroke(width = 1.8.dp.toPx())
        )
        drawCircle(
            color = color,
            radius = 2.dp.toPx(),
            center = Offset(w * 0.50f, h * 0.16f)
        )
        drawCircle(
            color = color,
            radius = 2.2.dp.toPx(),
            center = Offset(w * 0.50f, h * 0.54f)
        )
    }
}

private fun isIgnoringBatteryOptimizations(context: android.content.Context): Boolean {
    val pm = context.getSystemService(PowerManager::class.java) ?: return true
    return pm.isIgnoringBatteryOptimizations(context.packageName)
}

@SuppressLint("BatteryLife")
private fun requestIgnoreBatteryOptimization(context: android.content.Context) {
    val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
        data = Uri.parse("package:${context.packageName}")
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    runCatching { context.startActivity(intent) }.onFailure {
        openAppSettings(context)
    }
}

private fun appFeaturesSummaryText(isEn: Boolean): String {
    return if (isEn) {
        """
        • Instant Auto-Play in Your Car: Plays Travel Duaa automatically the moment your phone connects to your saved car Bluetooth (without requiring GPS movement).
        • Watch & Earbuds Isolation: Connecting or disconnecting smartwatches or earbuds never interrupts or cancels your car session.
        • Unified Voice (Sheikh Mishary Rashid Alafasy): Works 100% offline for Travel Duaa, Short Riding Duaa, Return Phrase (Ayiboon Ta’iboon), and Morning & Evening Adhkar.
        • Respects Calls & Other Audio: Never plays during active calls, stops immediately if a call arrives, and softly ducks Quran/Maps audio during Duaa.
        • Smart Trip Rules: Plays once per trip, skips quick fuel/errand stops, lowers volume automatically at night (12–5 AM), and appends the Return phrase after 2+ hours away.
        • Extra Tools: Electronic Tasbeeh counter, Trip Dhikr counter, Home Screen Widget, Quick Settings Tile, custom audio picker, and Samsung battery exemption helper.
        """.trimIndent()
    } else {
        """
        • التشغيل التلقائي عند ركوب سيارتك: يعمل دعاء السفر تلقائياً فور اتصال الهاتف ببلوتوث سيارتك المسجلة (مع إمكانية العمل دون انتظار سرعة GPS) ومرة واحدة فقط في الرحلة.
        • عزل الساعة والسماعة: فصل أو اتصال الساعة الذكية أو سماعات الأذن لا يوقف الدعاء ولا يلغي اتصال السيارة.
        • صوت موحد للشيخ مشاري راشد العفاسي (أوفلاين): يشمل دعاء السفر الكامل، دعاء الركوب المختصر للمشاوير السريعة، ذكر الرجوع (آيبون تائبون)، وأذكار الصباح والمساء كاملة مع إمكانية تشغيلها تلقائياً بعد الدعاء.
        • احترام المكالمات والخرائط: يتوقف فوراً عند وجود مكالمة أو ورود اتصال جديد، ويخفض صوت القرآن أو خرائط جوجل مؤقتاً وقت الدعاء ثم يعيده، مع خفض الصوت تلقائياً بالليل (12 ص – 5 ص).
        • حماية من التكرار وذكر الرجوع: يتجاهل التوقفات السريعة (مثل محطة البنزين)، ويضيف ذكر الرجوع تلقائياً إذا غبت عن السيارة ساعتين أو أكثر.
        • أدوات مساعدة: سبحة إلكترونية، عداد رحلات الذكر، ويدجت للشاشة الرئيسية، زر في شريط الإعدادات السريعة، اختيار ملف صوتي مخصص، واستثناء بطارية سامسونج.
        """.trimIndent()
    }
}

private fun shareSadaqahApp(context: android.content.Context, isEn: Boolean) {
    val shareResult = runCatching {
        val sourceApk = File(context.applicationInfo.sourceDir)
        val shareDir = File(context.cacheDir, "shared_apk").apply { mkdirs() }
        val targetApk = File(shareDir, "Duaa-AlSafar-Smart.apk")
        sourceApk.inputStream().use { input ->
            targetApk.outputStream().use { output ->
                input.copyTo(output)
            }
        }
        val apkUri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            targetApk
        )
        Intent(Intent.ACTION_SEND).apply {
            type = "application/vnd.android.package-archive"
            putExtra(Intent.EXTRA_STREAM, apkUri)
            putExtra(Intent.EXTRA_TITLE, "Duaa-AlSafar-Smart.apk")
            clipData = ClipData.newRawUri("Duaa-AlSafar-Smart.apk", apkUri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
    }

    shareResult.onSuccess { sendIntent ->
        runCatching {
            context.startActivity(
                Intent.createChooser(
                    sendIntent,
                    if (isEn) "Share App File (APK)" else "مشاركة ملف التطبيق (APK)"
                )
            )
        }
    }.onFailure {
        shareFeaturesGuide(context, isEn)
    }
}

private fun shareFeaturesGuide(context: android.content.Context, isEn: Boolean) {
    val text = if (isEn) {
        "Duaa AlSafar Smart — App Features:\n${appFeaturesSummaryText(true)}\n\nOngoing Charity (Sadaqah Jariyah) for Gaber Mohamed Mehany."
    } else {
        "تطبيق دعاء السفر الذكي — شرح ومميزات التطبيق:\n${appFeaturesSummaryText(false)}\n\nصدقة جارية على روح والدي جابر محمد مهني — نسألكم الدعاء له بالرحمة والمغفرة."
    }
    val sendIntent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_TEXT, text)
    }
    runCatching {
        context.startActivity(
            Intent.createChooser(
                sendIntent,
                if (isEn) "Share App Guide" else "مشاركة شرح البرنامج"
            )
        )
    }
}

private fun formatMillis(ms: Long): String {
    val totalSec = (ms / 1000L).coerceAtLeast(0L)
    val mins = totalSec / 60L
    val secs = totalSec % 60L
    return String.format(java.util.Locale.US, "%02d:%02d", mins, secs)
}

private fun resolveFileName(context: android.content.Context, uri: Uri): String? {
    return runCatching {
        context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
            val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            if (idx >= 0 && cursor.moveToFirst()) cursor.getString(idx) else null
        }
    }.getOrNull()
}

private fun checkMissingPermissions(context: android.content.Context): List<String> {
    val needed = mutableListOf(
        Manifest.permission.ACCESS_FINE_LOCATION
    )
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        needed.add(Manifest.permission.BLUETOOTH_CONNECT)
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        needed.add(Manifest.permission.POST_NOTIFICATIONS)
    }
    return needed.filter {
        ContextCompat.checkSelfPermission(context, it) != PackageManager.PERMISSION_GRANTED
    }
}

private fun permissionDisplayName(permission: String, isEn: Boolean): String {
    return when (permission) {
        Manifest.permission.ACCESS_FINE_LOCATION ->
            if (isEn) "Precise Location" else "الموقع الدقيق"
        Manifest.permission.BLUETOOTH_CONNECT ->
            if (isEn) "Nearby Devices (Bluetooth)" else "الأجهزة المجاورة (البلوتوث)"
        Manifest.permission.POST_NOTIFICATIONS ->
            if (isEn) "Notifications" else "الإشعارات"
        else -> permission.substringAfterLast('.')
    }
}

private fun openAppSettings(context: android.content.Context) {
    val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
        data = Uri.fromParts("package", context.packageName, null)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    runCatching { context.startActivity(intent) }
}

@SuppressLint("MissingPermission")
private fun loadPairedDevices(context: android.content.Context): List<PairedCarDevice> {
    val canReadBt = Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
        ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.BLUETOOTH_CONNECT
        ) == PackageManager.PERMISSION_GRANTED
    if (!canReadBt) return emptyList()

    val btManager = context.getSystemService(BluetoothManager::class.java) ?: return emptyList()
    val bonded = btManager.adapter?.bondedDevices ?: return emptyList()
    return bonded
        .map { PairedCarDevice(name = it.name ?: it.address, macAddress = it.address) }
        .sortedBy { it.name.lowercase() }
}

@SuppressLint("MissingPermission")
private fun startUiLocationUpdates(
    client: com.google.android.gms.location.FusedLocationProviderClient,
    callback: LocationCallback
) {
    runCatching {
        val req = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 1200L)
            .setMinUpdateIntervalMillis(800L)
            .setMinUpdateDistanceMeters(0f)
            .build()
        client.requestLocationUpdates(req, callback, Looper.getMainLooper())
    }
}

private fun sendServiceAction(context: android.content.Context, action: String) {
    val intent = Intent(context, CarMonitorService::class.java).apply {
        this.action = action
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && action == CarMonitorService.ACTION_START) {
        ContextCompat.startForegroundService(context, intent)
    } else {
        context.startService(intent)
    }
}
