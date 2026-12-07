package com.drivesense.duaa.ui

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothManager
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.OpenableColumns
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.drivesense.duaa.R
import com.drivesense.duaa.data.RulesStore
import com.drivesense.duaa.model.AppLanguage
import com.drivesense.duaa.model.DuaaPlaybackState
import com.drivesense.duaa.model.EngineState
import com.drivesense.duaa.model.MediaConflictPolicy
import com.drivesense.duaa.model.PairedCarDevice
import com.drivesense.duaa.service.CarMonitorService
import kotlin.math.roundToInt

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        RulesStore.init(this)

        setContent {
            val rules by RulesStore.rules.collectAsState()
            val isEn = rules.language == AppLanguage.ENGLISH
            val colors = darkColorScheme(
                background = Color(0xFF0B0F17),
                surface = Color(0xFF121824),
                primary = Color(0xFF38BDF8),
                onPrimary = Color(0xFF082F49),
                onBackground = Color(0xFFF1F5F9),
                onSurface = Color(0xFFF1F5F9)
            )
            MaterialTheme(colorScheme = colors) {
                CompositionLocalProvider(
                    LocalLayoutDirection provides if (isEn) LayoutDirection.Ltr else LayoutDirection.Rtl
                ) {
                    DuaaSafarDashboard()
                }
            }
        }
    }
}

@Composable
fun DuaaSafarDashboard() {
    val context = LocalContext.current
    val rules by RulesStore.rules.collectAsState()
    val snapshot by RulesStore.snapshot.collectAsState()
    val isEn = rules.language == AppLanguage.ENGLISH

    var pairedDevices by remember { mutableStateOf(loadPairedDevices(context)) }
    var missingPermissions by remember { mutableStateOf(checkMissingPermissions(context)) }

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

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = Color(0xFF0B0F17)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 24.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp)
        ) {
            // App Header with Logo & Language Switcher
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = Color(0xFF0B0F17),
                        border = BorderStroke(1.dp, Color(0xFF1E293B))
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.app_logo_horizon),
                            contentDescription = "Duaa AlSafar Logo",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(50.dp)
                                .clip(RoundedCornerShape(12.dp))
                        )
                    }
                    Column {
                        Text(
                            text = if (isEn) "Duaa AlSafar Smart" else "دعاء السفر الذكي",
                            fontSize = 20.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFFF8FAFC)
                        )
                        Text(
                            text = if (isEn) {
                                "Dev: Mohamed Gaber • 01011188337"
                            } else {
                                "تطوير: محمد جابر • 01011188337"
                            },
                            fontSize = 11.sp,
                            color = Color(0xFF94A3B8)
                        )
                    }
                }

                OutlinedButton(
                    onClick = {
                        val nextLang = if (isEn) AppLanguage.ARABIC else AppLanguage.ENGLISH
                        RulesStore.updateRules(context) { it.copy(language = nextLang) }
                        if (snapshot.serviceRunning) {
                            sendServiceAction(context, CarMonitorService.ACTION_REFRESH_LANG)
                        }
                    },
                    border = BorderStroke(1.dp, Color(0xFF334155))
                ) {
                    Text(
                        text = if (isEn) "العربية" else "English",
                        fontSize = 12.sp,
                        color = Color(0xFF38BDF8)
                    )
                }
            }

            Text(
                text = if (isEn) {
                    "Automatically plays Travel Duaa recited by Sheikh Yasser Al-Dosari once your car enters motion, while strictly respecting active calls."
                } else {
                    "يشتغل دعاء السفر بصوت الشيخ ياسر الدوسري تلقائياً بعد دخول سيارتك وانطلاقها، ويمتنع تماماً أو يتوقف فوراً أثناء المكالمات."
                },
                fontSize = 14.sp,
                color = Color(0xFF94A3B8)
            )

            // Permissions Alert
            if (missingPermissions.isNotEmpty()) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color(0xFF1E293B),
                    border = BorderStroke(1.dp, Color(0xFFF59E0B))
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            text = if (isEn) {
                                "Background Permissions Required"
                            } else {
                                "أذونات مطلوبة للعمل في الخلفية"
                            },
                            fontWeight = FontWeight.SemiBold,
                            color = Color(0xFFFDE68A)
                        )
                        Text(
                            text = if (isEn) {
                                "Bluetooth, Location, and Notification permissions are needed to detect when you drive your car."
                            } else {
                                "نحتاج إذن البلوتوث والموقع والإشعارات لاكتشاف دخول سيارتك."
                            },
                            fontSize = 13.sp,
                            color = Color(0xFFCBD5E1)
                        )
                        Button(
                            onClick = { permissionLauncher.launch(missingPermissions.toTypedArray()) },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF38BDF8))
                        ) {
                            Text(
                                text = if (isEn) "Grant Permissions & Start" else "منح الأذونات وتشغيل المراقب",
                                color = Color(0xFF082F49)
                            )
                        }
                    }
                }
            }

            // Live State Card
            val stateBorder = when (snapshot.state) {
                EngineState.ACTIVE_DRIVING -> Color(0xFF10B981)
                EngineState.CALL_DEFERRED -> Color(0xFFEF4444)
                EngineState.STANDBY -> Color(0xFFF59E0B)
                else -> Color(0xFF1E293B)
            }
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFF121824),
                border = BorderStroke(1.dp, stateBorder)
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = snapshot.state.label(isEn),
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFF8FAFC)
                    )
                    Text(
                        text = snapshot.reason,
                        fontSize = 13.sp,
                        color = Color(0xFFCBD5E1)
                    )
                    HorizontalDivider(color = Color(0xFF1E293B))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = if (isEn) {
                                "Speed: ${snapshot.signals.speedKmh.roundToInt()} km/h"
                            } else {
                                "السرعة: ${snapshot.signals.speedKmh.roundToInt()} كم/س"
                            },
                            fontSize = 12.sp,
                            color = Color(0xFF94A3B8)
                        )
                        Text(
                            text = if (snapshot.signals.onCall) {
                                if (isEn) "Active Call" else "في مكالمة"
                            } else {
                                if (isEn) "No Active Call" else "لا توجد مكالمة"
                            },
                            fontSize = 12.sp,
                            color = if (snapshot.signals.onCall) Color(0xFFFCA5A5) else Color(0xFF94A3B8)
                        )
                    }
                    val reciterLabel = rules.customAudioLabel ?: if (isEn) {
                        "Sheikh Yasser Al-Dosari"
                    } else {
                        "الشيخ ياسر الدوسري"
                    }
                    Text(
                        text = if (isEn) {
                            "Duaa: ${snapshot.duaaState.label(true)} ($reciterLabel)"
                        } else {
                            "الدعاء: ${snapshot.duaaState.label(false)} ($reciterLabel)"
                        },
                        fontSize = 12.sp,
                        color = Color(0xFF38BDF8)
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(
                            onClick = {
                                if (snapshot.serviceRunning) {
                                    sendServiceAction(context, CarMonitorService.ACTION_STOP)
                                } else if (missingPermissions.isNotEmpty()) {
                                    permissionLauncher.launch(missingPermissions.toTypedArray())
                                } else {
                                    sendServiceAction(context, CarMonitorService.ACTION_START)
                                }
                            }
                        ) {
                            Text(
                                if (snapshot.serviceRunning) {
                                    if (isEn) "Stop Monitor" else "إيقاف المراقبة"
                                } else {
                                    if (isEn) "Start Background" else "تشغيل المراقب بالخلفية"
                                }
                            )
                        }

                        OutlinedButton(
                            onClick = {
                                val action = if (snapshot.duaaState == DuaaPlaybackState.PLAYING) {
                                    CarMonitorService.ACTION_STOP_DUAA
                                } else {
                                    CarMonitorService.ACTION_TEST_DUAA
                                }
                                sendServiceAction(context, action)
                            }
                        ) {
                            Text(
                                if (snapshot.duaaState == DuaaPlaybackState.PLAYING) {
                                    if (isEn) "Stop Duaa" else "إيقاف الدعاء"
                                } else {
                                    if (isEn) "Test Duaa" else "تجربة الدعاء"
                                }
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        OutlinedButton(
                            onClick = { sendServiceAction(context, CarMonitorService.ACTION_TOGGLE_PASSENGER) }
                        ) {
                            Text(if (isEn) "I'm a Passenger" else "أنا راكب الآن")
                        }

                        OutlinedButton(
                            onClick = { audioPickerLauncher.launch(arrayOf("audio/*")) }
                        ) {
                            Text(if (isEn) "Custom Audio" else "اختيار صوت آخر")
                        }
                    }

                    if (rules.customAudioUri != null) {
                        TextButton(
                            onClick = {
                                RulesStore.updateRules(context) {
                                    it.copy(customAudioUri = null, customAudioLabel = null)
                                }
                            }
                        ) {
                            Text(
                                text = if (isEn) {
                                    "Restore Sheikh Yasser Al-Dosari Audio"
                                } else {
                                    "استعادة صوت الشيخ ياسر الدوسري"
                                },
                                color = Color(0xFF38BDF8)
                            )
                        }
                    }
                }
            }

            // Multi-Car Bluetooth Selection
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFF121824),
                border = BorderStroke(1.dp, Color(0xFF1E293B))
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = if (isEn) {
                            "Saved Cars (${rules.savedCarMacs.size})"
                        } else {
                            "سياراتك المسجلة (${rules.savedCarMacs.size})"
                        },
                        fontWeight = FontWeight.SemiBold,
                        color = Color(0xFFF8FAFC)
                    )
                    Text(
                        text = if (isEn) {
                            "Tap any paired Bluetooth device to add or remove it from your cars list."
                        } else {
                            "اضغط على أي جهاز بلوتوث لإضافته أو إزالته من قائمة سياراتك."
                        },
                        fontSize = 12.sp,
                        color = Color(0xFF94A3B8)
                    )
                    if (pairedDevices.isEmpty()) {
                        Text(
                            text = if (isEn) {
                                "Pair your car Bluetooth in phone settings and grant Bluetooth permission."
                            } else {
                                "قم بإقران بلوتوث سيارتك في إعدادات الهاتف ثم امنح إذن البلوتوث."
                            },
                            fontSize = 13.sp,
                            color = Color(0xFF94A3B8)
                        )
                    } else {
                        pairedDevices.forEach { device ->
                            val selected = rules.savedCarMacs.any {
                                it.equals(device.macAddress, ignoreCase = true)
                            }
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(
                                        if (selected) Color(0xFF0C4A6E) else Color(0xFF0F172A),
                                        RoundedCornerShape(10.dp)
                                    )
                                    .clickable {
                                        RulesStore.updateRules(context) { curr ->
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
                                    }
                                    .padding(12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(device.name, color = Color(0xFFF1F5F9), fontSize = 14.sp)
                                Text(
                                    if (selected) {
                                        if (isEn) "My Car" else "سيارتي"
                                    } else {
                                        if (isEn) "Add" else "إضافة"
                                    },
                                    color = if (selected) Color(0xFF38BDF8) else Color(0xFF64748B),
                                    fontSize = 12.sp
                                )
                            }
                        }
                    }
                }
            }

            // Smart Rules & Audio Controls
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFF121824),
                border = BorderStroke(1.dp, Color(0xFF1E293B))
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        text = if (isEn) "Smart Rules & Audio" else "القواعد الذكية والصوت",
                        fontWeight = FontWeight.SemiBold,
                        color = Color(0xFFF8FAFC)
                    )

                    Text(
                        text = if (isEn) {
                            "Driving speed threshold: ${rules.speedThresholdKmh} km/h"
                        } else {
                            "حد سرعة تأكيد القيادة: ${rules.speedThresholdKmh} كم/س"
                        },
                        fontSize = 13.sp,
                        color = Color(0xFFCBD5E1)
                    )
                    Slider(
                        value = rules.speedThresholdKmh.toFloat(),
                        onValueChange = { v ->
                            RulesStore.updateRules(context) { it.copy(speedThresholdKmh = v.roundToInt()) }
                        },
                        valueRange = 5f..35f
                    )

                    Text(
                        text = if (isEn) {
                            "Quick-stop grace period (fuel/errand): ${rules.quickStopGraceMinutes} min"
                        } else {
                            "مهلة التوقف السريع (بنزينة/مشوار): ${rules.quickStopGraceMinutes} دقيقة"
                        },
                        fontSize = 13.sp,
                        color = Color(0xFFCBD5E1)
                    )
                    Slider(
                        value = rules.quickStopGraceMinutes.toFloat(),
                        onValueChange = { v ->
                            RulesStore.updateRules(context) { it.copy(quickStopGraceMinutes = v.roundToInt()) }
                        },
                        valueRange = 0f..30f
                    )

                    RuleSwitchRow(
                        label = if (isEn) "Play once per trip" else "تشغيل مرة واحدة لكل رحلة",
                        checked = rules.playOncePerTrip
                    ) { checked ->
                        RulesStore.updateRules(context) { it.copy(playOncePerTrip = checked) }
                    }

                    RuleSwitchRow(
                        label = if (isEn) {
                            "Ensure audible volume & restore afterwards"
                        } else {
                            "تأمين مستوى صوت مسموع وإرجاعه بعد الدعاء"
                        },
                        checked = rules.ensureAudibleVolume
                    ) { checked ->
                        RulesStore.updateRules(context) { it.copy(ensureAudibleVolume = checked) }
                    }

                    RuleSwitchRow(
                        label = if (isEn) {
                            "Night quiet volume (12 AM – 5 AM)"
                        } else {
                            "صوت أهدى تلقائياً بالليل (12 ص - 5 ص)"
                        },
                        checked = rules.nightQuietMode
                    ) { checked ->
                        RulesStore.updateRules(context) { it.copy(nightQuietMode = checked) }
                    }

                    RuleSwitchRow(
                        label = if (isEn) {
                            "Wait if Quran or other audio is playing"
                        } else {
                            "انتظار إذا كان هناك قرآن أو صوت آخر يعمل"
                        },
                        checked = rules.mediaConflictPolicy == MediaConflictPolicy.WAIT
                    ) { waitEnabled ->
                        RulesStore.updateRules(context) {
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

            // Offline Trip History Log
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFF121824),
                border = BorderStroke(1.dp, Color(0xFF1E293B))
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (isEn) "Trip & Decision History" else "سجل الرحلات والقرارات",
                            fontWeight = FontWeight.SemiBold,
                            color = Color(0xFFF8FAFC)
                        )
                        if (snapshot.lastEventLog.isNotEmpty()) {
                            TextButton(onClick = { RulesStore.clearLogs(context) }) {
                                Text(
                                    text = if (isEn) "Clear" else "مسح",
                                    color = Color(0xFF94A3B8),
                                    fontSize = 12.sp
                                )
                            }
                        }
                    }
                    if (snapshot.lastEventLog.isEmpty()) {
                        Text(
                            text = if (isEn) "No recorded trips yet." else "لا توجد رحلات مسجلة بعد.",
                            fontSize = 12.sp,
                            color = Color(0xFF64748B)
                        )
                    } else {
                        snapshot.lastEventLog.take(10).forEach { logLine ->
                            Text(
                                text = logLine,
                                fontSize = 12.sp,
                                color = Color(0xFFCBD5E1)
                            )
                        }
                    }
                }
            }

            // Duaa Text Reference
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFF121824),
                border = BorderStroke(1.dp, Color(0xFF1E293B))
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Text(
                        text = if (isEn) "Travel Duaa Text" else "نص دعاء السفر",
                        fontWeight = FontWeight.SemiBold,
                        color = Color(0xFFF8FAFC)
                    )
                    Spacer(Modifier.height(8.dp))
                    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                        Text(
                            text = stringResource(R.string.duaa_safar_text),
                            fontSize = 13.sp,
                            lineHeight = 22.sp,
                            color = Color(0xFFCBD5E1),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }

            // Sadaqah Jariyah Dedication & Developer Attribution
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFF121824),
                border = BorderStroke(1.dp, Color(0xFF334155))
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(18.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = if (isEn) {
                            "Ongoing Charity (Sadaqah Jariyah) for the Soul of My Late Father"
                        } else {
                            "صدقة جارية على روح المغفور له بإذن الله"
                        },
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = Color(0xFFFBBF24),
                        textAlign = TextAlign.Center
                    )
                    Text(
                        text = if (isEn) {
                            "Gaber Mohamed Mehany"
                        } else {
                            "والدي: جابر محمد مهني"
                        },
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFF8FAFC),
                        textAlign = TextAlign.Center
                    )
                    Text(
                        text = if (isEn) {
                            "Please keep him in your prayers for mercy and forgiveness"
                        } else {
                            "فضلاً وليس أمراً الدعاء له بالرحمة والمغفرة"
                        },
                        fontSize = 12.sp,
                        color = Color(0xFFCBD5E1),
                        textAlign = TextAlign.Center
                    )
                    HorizontalDivider(
                        modifier = Modifier.padding(vertical = 4.dp),
                        color = Color(0xFF1E293B)
                    )
                    Text(
                        text = if (isEn) {
                            "Developed by: Mohamed Gaber"
                        } else {
                            "تطوير وبرمجة: محمد جابر"
                        },
                        fontSize = 12.sp,
                        color = Color(0xFF94A3B8),
                        textAlign = TextAlign.Center
                    )
                    Text(
                        text = "01011188337",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Medium,
                        color = Color(0xFF38BDF8),
                        textAlign = TextAlign.Center
                    )
                }
            }
        }
    }
}

@Composable
private fun RuleSwitchRow(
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
            color = Color(0xFFCBD5E1),
            fontSize = 13.sp,
            modifier = Modifier.weight(1f).padding(end = 12.dp)
        )
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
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
        Manifest.permission.ACCESS_FINE_LOCATION,
        Manifest.permission.READ_PHONE_STATE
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
