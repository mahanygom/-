package com.drivesense.duaa.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.widget.RemoteViews
import com.drivesense.duaa.R
import com.drivesense.duaa.data.RulesStore
import com.drivesense.duaa.model.AppLanguage
import com.drivesense.duaa.model.DuaaPlaybackState
import com.drivesense.duaa.model.UserOverride
import com.drivesense.duaa.service.CarMonitorService
import com.drivesense.duaa.ui.MainActivity

class DuaaWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        RulesStore.init(context)
        for (appWidgetId in appWidgetIds) {
            appWidgetManager.updateAppWidget(appWidgetId, buildViews(context))
        }
    }

    companion object {
        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val component = ComponentName(context, DuaaWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            if (ids.isEmpty()) return
            val views = buildViews(context)
            for (id in ids) {
                manager.updateAppWidget(id, views)
            }
        }

        private fun buildViews(context: Context): RemoteViews {
            val rules = RulesStore.rules.value
            val snapshot = RulesStore.snapshot.value
            val isEn = rules.language == AppLanguage.ENGLISH
            val isPlaying = snapshot.duaaState == DuaaPlaybackState.PLAYING
            val isPassenger = snapshot.signals.userOverride == UserOverride.PASSENGER

            val views = RemoteViews(context.packageName, R.layout.duaa_widget)
            views.setTextViewText(
                R.id.widget_title,
                if (isEn) "Travel Duaa Smart" else "دعاء السفر الذكي"
            )
            views.setTextViewText(
                R.id.widget_counter,
                if (isEn) {
                    "${snapshot.totalDuaaPlaysCount} trips"
                } else {
                    "${snapshot.totalDuaaPlaysCount} رحلة"
                }
            )
            views.setTextViewText(
                R.id.widget_status,
                when {
                    isPlaying -> snapshot.activeAudioTrack.label(isEn)
                    isPassenger -> if (isEn) "Passenger mode paused" else "وضع الراكب مُفعّل"
                    snapshot.signals.connectedDeviceName != null -> snapshot.signals.connectedDeviceName
                    else -> if (isEn) "Sheikh Mishary Alafasy" else "بصوت الشيخ مشاري راشد العفاسي"
                }
            )
            views.setTextViewText(
                R.id.widget_btn_play,
                if (isPlaying) {
                    if (isEn) "Stop Audio" else "إيقاف الصوت"
                } else {
                    if (isEn) "Play Duaa" else "تشغيل الدعاء"
                }
            )
            views.setTextViewText(
                R.id.widget_btn_passenger,
                if (isPassenger) {
                    if (isEn) "Resume" else "إلغاء الراكب"
                } else {
                    if (isEn) "Passenger" else "أنا راكب"
                }
            )

            val openIntent = PendingIntent.getActivity(
                context,
                10,
                Intent(context, MainActivity::class.java),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
            )
            views.setOnClickPendingIntent(R.id.widget_root, openIntent)

            val playAction = if (isPlaying) {
                CarMonitorService.ACTION_STOP_DUAA
            } else {
                CarMonitorService.ACTION_TEST_DUAA
            }
            views.setOnClickPendingIntent(
                R.id.widget_btn_play,
                servicePendingIntent(context, 11, playAction)
            )
            views.setOnClickPendingIntent(
                R.id.widget_btn_passenger,
                servicePendingIntent(context, 12, CarMonitorService.ACTION_TOGGLE_PASSENGER)
            )
            return views
        }

        private fun servicePendingIntent(
            context: Context,
            requestCode: Int,
            action: String
        ): PendingIntent {
            val intent = Intent(context, CarMonitorService::class.java).apply {
                this.action = action
            }
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                PendingIntent.getForegroundService(
                    context,
                    requestCode,
                    intent,
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                )
            } else {
                PendingIntent.getService(
                    context,
                    requestCode,
                    intent,
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                )
            }
        }
    }
}
