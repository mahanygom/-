package com.drivesense.duaa.service

import android.content.Intent
import android.graphics.drawable.Icon
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import androidx.core.content.ContextCompat
import com.drivesense.duaa.R
import com.drivesense.duaa.data.RulesStore
import com.drivesense.duaa.model.AppLanguage
import com.drivesense.duaa.model.DuaaPlaybackState

class DuaaQuickTileService : TileService() {

    override fun onStartListening() {
        super.onStartListening()
        RulesStore.init(this)
        refreshTile()
    }

    override fun onClick() {
        super.onClick()
        RulesStore.init(this)
        val isPlaying = RulesStore.snapshot.value.duaaState == DuaaPlaybackState.PLAYING
        val intent = Intent(this, CarMonitorService::class.java).apply {
            action = if (isPlaying) {
                CarMonitorService.ACTION_STOP_DUAA
            } else {
                CarMonitorService.ACTION_TEST_DUAA
            }
        }
        ContextCompat.startForegroundService(this, intent)
        refreshTile(forcePlaying = !isPlaying)
    }

    private fun refreshTile(forcePlaying: Boolean? = null) {
        val tile = qsTile ?: return
        val isEn = RulesStore.rules.value.language == AppLanguage.ENGLISH
        val snapshot = RulesStore.snapshot.value
        val playing = forcePlaying ?: (snapshot.duaaState == DuaaPlaybackState.PLAYING)

        tile.state = if (playing) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        tile.label = if (isEn) "Travel Duaa" else "دعاء السفر"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            tile.subtitle = if (playing) {
                if (isEn) "Playing" else "يعمل الآن"
            } else {
                if (isEn) "Mishary Alafasy" else "مشاري العفاسي"
            }
        }
        tile.icon = Icon.createWithResource(this, R.drawable.ic_launcher_foreground)
        tile.updateTile()
    }
}
