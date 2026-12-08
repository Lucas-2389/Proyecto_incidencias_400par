package com.example.incidencias_mobile

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

/**
 * Llamadas desde la app: con permiso de llamadas marca directamente; sin permiso, o si el
 * sistema rechaza la llamada directa, abre el marcador con el número ya escrito.
 */
class MainActivity : FlutterActivity() {
    private val callPermissionRequest = 4105
    private var pendingNumber: String? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "incidencias/telefono")
            .setMethodCallHandler { call, result ->
                if (call.method != "llamar") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                val number = call.argument<String>("numero")?.filter { it.isDigit() || it == '+' }
                if (number.isNullOrEmpty()) {
                    result.success(false)
                    return@setMethodCallHandler
                }
                if (checkSelfPermission(Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED) {
                    result.success(placeCall(number))
                } else {
                    pendingNumber = number
                    requestPermissions(arrayOf(Manifest.permission.CALL_PHONE), callPermissionRequest)
                    result.success(true)
                }
            }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != callPermissionRequest) return
        val number = pendingNumber ?: return
        pendingNumber = null
        if (grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) placeCall(number) else openDialer(number)
    }

    private fun placeCall(number: String): Boolean = try {
        startActivity(Intent(Intent.ACTION_CALL, Uri.parse("tel:$number")))
        true
    } catch (_: Exception) {
        openDialer(number)
    }

    private fun openDialer(number: String): Boolean = try {
        startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:$number")))
        true
    } catch (_: Exception) {
        false
    }
}
