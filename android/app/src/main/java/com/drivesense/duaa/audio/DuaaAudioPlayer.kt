package com.drivesense.duaa.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.Uri
import com.drivesense.duaa.R
import kotlin.math.roundToInt

class DuaaAudioPlayer(private val context: Context) {

    private var mediaPlayer: MediaPlayer? = null
    private var focusRequest: AudioFocusRequest? = null
    private var savedPreviousVolume: Int? = null
    private var playlistRawIds: List<Int> = emptyList()
    private var playlistIndex: Int = 0
    private val audioManager =
        context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

    @Volatile
    var isPlaying: Boolean = false
        private set

    fun play(
        customAudioUri: String?,
        volumePercent: Int?,
        onStarted: () -> Unit,
        onCompleted: () -> Unit,
        onInterrupted: () -> Unit
    ) {
        playSequence(
            rawResIds = listOf(R.raw.duaa_safar),
            customAudioUri = customAudioUri,
            volumePercent = volumePercent,
            onTrackChanged = {},
            onStarted = onStarted,
            onCompleted = onCompleted,
            onInterrupted = onInterrupted
        )
    }

    fun playSequence(
        rawResIds: List<Int>,
        customAudioUri: String? = null,
        volumePercent: Int?,
        onTrackChanged: (Int) -> Unit = {},
        onStarted: () -> Unit,
        onCompleted: () -> Unit,
        onInterrupted: () -> Unit
    ) {
        stop()

        val attributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build()

        val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            .setAudioAttributes(attributes)
            .setAcceptsDelayedFocusGain(false)
            .setOnAudioFocusChangeListener { focusChange ->
                when (focusChange) {
                    AudioManager.AUDIOFOCUS_LOSS,
                    AudioManager.AUDIOFOCUS_LOSS_TRANSIENT -> {
                        if (isPlaying) {
                            stop()
                            onInterrupted()
                        }
                    }
                    AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK -> {
                        mediaPlayer?.setVolume(0.2f, 0.2f)
                    }
                    AudioManager.AUDIOFOCUS_GAIN -> {
                        mediaPlayer?.setVolume(1.0f, 1.0f)
                    }
                }
            }
            .build()

        focusRequest = request
        val focusGranted = audioManager.requestAudioFocus(request)
        if (focusGranted != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            onInterrupted()
            return
        }

        if (volumePercent != null) {
            applyTemporaryStreamVolume(volumePercent)
        }

        playlistRawIds = if (rawResIds.isEmpty()) listOf(R.raw.duaa_safar) else rawResIds
        playlistIndex = 0
        isPlaying = true
        onStarted()

        startQueueIndex(
            index = 0,
            customAudioUri = customAudioUri,
            attributes = attributes,
            onTrackChanged = onTrackChanged,
            onCompleted = onCompleted
        )
    }

    private fun startQueueIndex(
        index: Int,
        customAudioUri: String?,
        attributes: AudioAttributes,
        onTrackChanged: (Int) -> Unit,
        onCompleted: () -> Unit
    ) {
        if (!isPlaying || index >= playlistRawIds.size) {
            stop()
            onCompleted()
            return
        }

        val currentRawId = playlistRawIds[index]
        onTrackChanged(currentRawId)

        val player = createPlayer(
            customUri = if (index == 0) customAudioUri else null,
            fallbackRawId = currentRawId,
            attributes = attributes
        )
        if (player == null) {
            if (index + 1 < playlistRawIds.size) {
                startQueueIndex(index + 1, null, attributes, onTrackChanged, onCompleted)
            } else {
                stop()
                onCompleted()
            }
            return
        }

        player.setOnCompletionListener {
            releaseCurrentPlayerOnly()
            val nextIdx = index + 1
            if (isPlaying && nextIdx < playlistRawIds.size) {
                playlistIndex = nextIdx
                startQueueIndex(nextIdx, null, attributes, onTrackChanged, onCompleted)
            } else {
                stop()
                onCompleted()
            }
        }
        player.setOnErrorListener { _, _, _ ->
            stop()
            onCompleted()
            true
        }

        mediaPlayer = player
        player.start()
    }

    private fun createPlayer(
        customUri: String?,
        fallbackRawId: Int,
        attributes: AudioAttributes
    ): MediaPlayer? {
        if (!customUri.isNullOrBlank()) {
            val customPlayer = runCatching {
                MediaPlayer().apply {
                    setAudioAttributes(attributes)
                    setDataSource(context, Uri.parse(customUri))
                    prepare()
                }
            }.getOrNull()
            if (customPlayer != null) return customPlayer
        }

        return MediaPlayer.create(
            context,
            fallbackRawId,
            attributes,
            AudioManager.AUDIO_SESSION_ID_GENERATE
        )
    }

    private fun applyTemporaryStreamVolume(targetPercent: Int) {
        try {
            val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
            val currentVol = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)
            val desiredVol = ((targetPercent.coerceIn(10, 100) / 100f) * maxVol).roundToInt()
                .coerceIn(1, maxVol)
            if (currentVol != desiredVol) {
                savedPreviousVolume = currentVol
                audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, desiredVol, 0)
            }
        } catch (_: SecurityException) {
            // Ignore if Do Not Disturb restricts volume changes
        }
    }

    private fun restoreStreamVolume() {
        val prev = savedPreviousVolume ?: return
        savedPreviousVolume = null
        try {
            audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, prev, 0)
        } catch (_: SecurityException) {
            // Ignore
        }
    }

    private fun releaseCurrentPlayerOnly() {
        try {
            mediaPlayer?.let { player ->
                if (player.isPlaying) {
                    player.stop()
                }
                player.release()
            }
        } catch (_: IllegalStateException) {
            // Ignore
        } finally {
            mediaPlayer = null
        }
    }

    fun stop() {
        isPlaying = false
        playlistRawIds = emptyList()
        playlistIndex = 0
        releaseCurrentPlayerOnly()
        restoreStreamVolume()
        abandonFocus()
    }

    fun currentPositionMs(): Long {
        if (!isPlaying) return 0L
        return runCatching { mediaPlayer?.currentPosition?.toLong()?.coerceAtLeast(0L) ?: 0L }
            .getOrDefault(0L)
    }

    fun durationMs(): Long {
        if (!isPlaying) return 0L
        return runCatching { mediaPlayer?.duration?.toLong()?.coerceAtLeast(0L) ?: 0L }
            .getOrDefault(0L)
    }

    private fun abandonFocus() {
        focusRequest?.let { req ->
            audioManager.abandonAudioFocusRequest(req)
        }
        focusRequest = null
    }
}
