import JSZip from 'jszip';

import buildApkYml from '../../android/.github/workflows/build-apk.yml?raw';
import settingsGradle from '../../android/settings.gradle.kts?raw';
import rootBuildGradle from '../../android/build.gradle.kts?raw';
import gradleProperties from '../../android/gradle.properties?raw';
import gradleWrapperProperties from '../../android/gradle/wrapper/gradle-wrapper.properties?raw';
import appBuildGradle from '../../android/app/build.gradle.kts?raw';
import proguardRules from '../../android/app/proguard-rules.pro?raw';
import androidManifest from '../../android/app/src/main/AndroidManifest.xml?raw';
import stringsXml from '../../android/app/src/main/res/values/strings.xml?raw';
import themesXml from '../../android/app/src/main/res/values/themes.xml?raw';
import icLauncherBgXml from '../../android/app/src/main/res/drawable/ic_launcher_background.xml?raw';
import icLauncherFgXml from '../../android/app/src/main/res/drawable/ic_launcher_foreground.xml?raw';
import widgetBgXml from '../../android/app/src/main/res/drawable/duaa_widget_bg.xml?raw';
import widgetBtnGoldXml from '../../android/app/src/main/res/drawable/duaa_widget_btn_gold.xml?raw';
import widgetBtnOutlineXml from '../../android/app/src/main/res/drawable/duaa_widget_btn_outline.xml?raw';
import widgetLayoutXml from '../../android/app/src/main/res/layout/duaa_widget.xml?raw';
import widgetInfoXml from '../../android/app/src/main/res/xml/duaa_widget_info.xml?raw';
import filePathsXml from '../../android/app/src/main/res/xml/file_paths.xml?raw';
import icLauncherXml from '../../android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml?raw';
import icLauncherRoundXml from '../../android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml?raw';
import modelsKt from '../../android/app/src/main/java/com/drivesense/duaa/model/DriveContextModels.kt?raw';
import rulesStoreKt from '../../android/app/src/main/java/com/drivesense/duaa/data/RulesStore.kt?raw';
import evaluatorKt from '../../android/app/src/main/java/com/drivesense/duaa/engine/ContextEvaluator.kt?raw';
import audioPlayerKt from '../../android/app/src/main/java/com/drivesense/duaa/audio/DuaaAudioPlayer.kt?raw';
import monitorServiceKt from '../../android/app/src/main/java/com/drivesense/duaa/service/CarMonitorService.kt?raw';
import quickTileServiceKt from '../../android/app/src/main/java/com/drivesense/duaa/service/DuaaQuickTileService.kt?raw';
import widgetProviderKt from '../../android/app/src/main/java/com/drivesense/duaa/widget/DuaaWidgetProvider.kt?raw';
import btReceiverKt from '../../android/app/src/main/java/com/drivesense/duaa/receiver/CarBluetoothReceiver.kt?raw';
import mainActivityKt from '../../android/app/src/main/java/com/drivesense/duaa/ui/MainActivity.kt?raw';
import logoHorizonAssetUrl from '../assets/images/logo_sky_horizon_1796665986085.jpg';

export interface AndroidProjectFile {
  path: string;
  label: string;
  category: 'kotlin' | 'config' | 'manifest';
  content: string;
}

export const ANDROID_PROJECT_FILES: AndroidProjectFile[] = [
  {
    path: '.github/workflows/build-apk.yml',
    label: 'build-apk.yml (بناء APK تلقائياً على GitHub)',
    category: 'config',
    content: buildApkYml,
  },
  {
    path: 'app/src/main/java/com/drivesense/duaa/service/CarMonitorService.kt',
    label: 'CarMonitorService.kt (الخدمة الخلفية والبلوتوث)',
    category: 'kotlin',
    content: monitorServiceKt,
  },
  {
    path: 'app/src/main/java/com/drivesense/duaa/service/DuaaQuickTileService.kt',
    label: 'DuaaQuickTileService.kt (أيقونة الإعدادات السريعة)',
    category: 'kotlin',
    content: quickTileServiceKt,
  },
  {
    path: 'app/src/main/java/com/drivesense/duaa/widget/DuaaWidgetProvider.kt',
    label: 'DuaaWidgetProvider.kt (ويدجت الشاشة الرئيسية)',
    category: 'kotlin',
    content: widgetProviderKt,
  },
  {
    path: 'app/src/main/java/com/drivesense/duaa/engine/ContextEvaluator.kt',
    label: 'ContextEvaluator.kt (محرك القرار)',
    category: 'kotlin',
    content: evaluatorKt,
  },
  {
    path: 'app/src/main/java/com/drivesense/duaa/audio/DuaaAudioPlayer.kt',
    label: 'DuaaAudioPlayer.kt (مشغل الدعاء والأذكار)',
    category: 'kotlin',
    content: audioPlayerKt,
  },
  {
    path: 'app/src/main/java/com/drivesense/duaa/receiver/CarBluetoothReceiver.kt',
    label: 'CarBluetoothReceiver.kt (مستقبل البلوتوث)',
    category: 'kotlin',
    content: btReceiverKt,
  },
  {
    path: 'app/src/main/java/com/drivesense/duaa/ui/MainActivity.kt',
    label: 'MainActivity.kt (واجهة Compose والأذكار والسبحة)',
    category: 'kotlin',
    content: mainActivityKt,
  },
  {
    path: 'app/src/main/java/com/drivesense/duaa/data/RulesStore.kt',
    label: 'RulesStore.kt (حفظ الإعدادات والعدادات)',
    category: 'kotlin',
    content: rulesStoreKt,
  },
  {
    path: 'app/src/main/java/com/drivesense/duaa/model/DriveContextModels.kt',
    label: 'DriveContextModels.kt (نماذج البيانات)',
    category: 'kotlin',
    content: modelsKt,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    label: 'AndroidManifest.xml (الأذونات والخدمات والويدجت)',
    category: 'manifest',
    content: androidManifest,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    label: 'strings.xml (النصوص العربية)',
    category: 'manifest',
    content: stringsXml,
  },
  {
    path: 'app/src/main/res/values/themes.xml',
    label: 'themes.xml',
    category: 'manifest',
    content: themesXml,
  },
  {
    path: 'app/src/main/res/layout/duaa_widget.xml',
    label: 'duaa_widget.xml (تصميم الويدجت)',
    category: 'manifest',
    content: widgetLayoutXml,
  },
  {
    path: 'app/src/main/res/xml/duaa_widget_info.xml',
    label: 'duaa_widget_info.xml',
    category: 'manifest',
    content: widgetInfoXml,
  },
  {
    path: 'app/src/main/res/xml/file_paths.xml',
    label: 'file_paths.xml (مشاركة ملف التثبيت APK)',
    category: 'manifest',
    content: filePathsXml,
  },
  {
    path: 'app/src/main/res/drawable/duaa_widget_bg.xml',
    label: 'duaa_widget_bg.xml',
    category: 'manifest',
    content: widgetBgXml,
  },
  {
    path: 'app/src/main/res/drawable/duaa_widget_btn_gold.xml',
    label: 'duaa_widget_btn_gold.xml',
    category: 'manifest',
    content: widgetBtnGoldXml,
  },
  {
    path: 'app/src/main/res/drawable/duaa_widget_btn_outline.xml',
    label: 'duaa_widget_btn_outline.xml',
    category: 'manifest',
    content: widgetBtnOutlineXml,
  },
  {
    path: 'app/src/main/res/drawable/ic_launcher_foreground.xml',
    label: 'ic_launcher_foreground.xml (شعار التطبيق)',
    category: 'manifest',
    content: icLauncherFgXml,
  },
  {
    path: 'app/src/main/res/drawable/ic_launcher_background.xml',
    label: 'ic_launcher_background.xml',
    category: 'manifest',
    content: icLauncherBgXml,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    label: 'ic_launcher.xml',
    category: 'manifest',
    content: icLauncherXml,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
    label: 'ic_launcher_round.xml',
    category: 'manifest',
    content: icLauncherRoundXml,
  },
  {
    path: 'app/build.gradle.kts',
    label: 'app/build.gradle.kts',
    category: 'config',
    content: appBuildGradle,
  },
  {
    path: 'build.gradle.kts',
    label: 'build.gradle.kts',
    category: 'config',
    content: rootBuildGradle,
  },
  {
    path: 'settings.gradle.kts',
    label: 'settings.gradle.kts',
    category: 'config',
    content: settingsGradle,
  },
  {
    path: 'gradle.properties',
    label: 'gradle.properties',
    category: 'config',
    content: gradleProperties,
  },
  {
    path: 'gradle/wrapper/gradle-wrapper.properties',
    label: 'gradle-wrapper.properties',
    category: 'config',
    content: gradleWrapperProperties,
  },
  {
    path: 'app/proguard-rules.pro',
    label: 'proguard-rules.pro',
    category: 'config',
    content: proguardRules,
  },
];

const RAW_AUDIO_ASSETS = [
  'duaa_safar.mp3',
  'duaa_riding.mp3',
  'duaa_return.mp3',
  'adkar_sabah.mp3',
  'adkar_masaa.mp3',
];

export async function buildAndDownloadAndroidZip(): Promise<void> {
  const zip = new JSZip();

  for (const file of ANDROID_PROJECT_FILES) {
    zip.file(file.path, file.content);
  }

  const audioFetches = RAW_AUDIO_ASSETS.map(async (name) => {
    const res = await fetch(`/audio/${name}`);
    if (!res.ok) {
      throw new Error(`تعذر تضمين ملف الصوت (${name}) داخل الحزمة.`);
    }
    const buf = await res.arrayBuffer();
    zip.file(`app/src/main/res/raw/${name}`, buf);
  });

  const logoFetch = fetch(logoHorizonAssetUrl).then(async (res) => {
    if (res.ok) {
      const logoBuffer = await res.arrayBuffer();
      zip.file('app/src/main/res/drawable/app_logo_horizon.jpg', logoBuffer);
    }
  });

  await Promise.all([...audioFetches, logoFetch]);

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Duaa-AlSafar-Smart-Android.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
