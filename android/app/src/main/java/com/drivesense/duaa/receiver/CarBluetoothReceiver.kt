package com.drivesense.duaa.receiver

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import com.drivesense.duaa.data.RulesStore
import com.drivesense.duaa.service.CarMonitorService

class CarBluetoothReceiver : BroadcastReceiver() {

    @SuppressLint("MissingPermission")
    override fun onReceive(context: Context, intent: Intent) {
        RulesStore.init(context)
        val rules = RulesStore.rules.value
        if (!rules.monitorEnabled) return

        val hasBtPermission = Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.BLUETOOTH_CONNECT
            ) == PackageManager.PERMISSION_GRANTED
        if (!hasBtPermission) return

        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED -> {
                val startIntent = Intent(context, CarMonitorService::class.java).apply {
                    action = CarMonitorService.ACTION_START
                }
                ContextCompat.startForegroundService(context, startIntent)
            }

            BluetoothDevice.ACTION_ACL_CONNECTED -> {
                val device = extractDevice(intent) ?: return
                val serviceIntent = Intent(context, CarMonitorService::class.java).apply {
                    action = CarMonitorService.ACTION_BT_CONNECTED
                    putExtra(CarMonitorService.EXTRA_DEVICE_ADDRESS, device.address)
                    putExtra(CarMonitorService.EXTRA_DEVICE_NAME, device.name)
                }
                ContextCompat.startForegroundService(context, serviceIntent)
            }

            BluetoothDevice.ACTION_ACL_DISCONNECTED -> {
                val device = extractDevice(intent) ?: return
                val serviceIntent = Intent(context, CarMonitorService::class.java).apply {
                    action = CarMonitorService.ACTION_BT_DISCONNECTED
                    putExtra(CarMonitorService.EXTRA_DEVICE_ADDRESS, device.address)
                }
                ContextCompat.startForegroundService(context, serviceIntent)
            }
        }
    }

    private fun extractDevice(intent: Intent): BluetoothDevice? {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java)
        } else {
            @Suppress("DEPRECATION")
            intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE)
        }
    }
}
