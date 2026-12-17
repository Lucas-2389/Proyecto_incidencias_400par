import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import 'app_theme.dart';

/// Llamadas desde la app: el ciudadano confirma una vez y el teléfono marca directamente.
///
/// En Android se usa un canal propio que pide el permiso de llamadas. Si el permiso se niega
/// o el sistema no permite la llamada directa, se abre el marcador con el número ya escrito.
class PhoneCalls {
  static const _channel = MethodChannel('incidencias/telefono');

  /// Deja solo dígitos y el signo +, por ejemplo «066-314002» → «066314002».
  static String digits(String raw) => raw.replaceAll(RegExp(r'[^0-9+]'), '');

  static Future<bool> call(String raw) async {
    final number = digits(raw);
    if (number.isEmpty) return false;
    try {
      final placed = await _channel.invokeMethod<bool>('llamar', {
        'numero': number,
      });
      if (placed == true) return true;
    } on MissingPluginException {
      // Sin canal nativo (pruebas u otras plataformas): se usa el marcador.
    } on PlatformException {
      // El sistema rechazó la llamada directa: se usa el marcador.
    }
    try {
      return await launchUrl(Uri(scheme: 'tel', path: number));
    } catch (_) {
      return false;
    }
  }
}

/// Muestra el número en grande y, al confirmar, llama. Devuelve false si no se pudo llamar.
Future<void> confirmAndCall(
  BuildContext context, {
  required String name,
  required String phone,
}) async {
  final number = PhoneCalls.digits(phone);
  final confirmed = await showModalBottomSheet<bool>(
    context: context,
    showDragHandle: true,
    builder: (context) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              name,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Text(
              number,
              key: const Key('callNumber'),
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 40,
                fontWeight: FontWeight.w800,
                letterSpacing: 2,
              ),
            ),
            const SizedBox(height: 20),
            FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.stages.last,
                minimumSize: const Size.fromHeight(56),
              ),
              onPressed: () => Navigator.pop(context, true),
              icon: const Icon(Icons.call),
              label: const Text('Llamar ahora'),
            ),
            const SizedBox(height: 8),
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Cancelar'),
            ),
          ],
        ),
      ),
    ),
  );
  if (confirmed != true) return;
  final placed = await PhoneCalls.call(number);
  if (!placed && context.mounted) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('No se pudo llamar. Marca el $number manualmente.'),
      ),
    );
  }
}
