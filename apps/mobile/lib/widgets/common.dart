import 'package:flutter/material.dart';
import '../core/app_theme.dart';

class ScreenIntro extends StatelessWidget {
  const ScreenIntro({
    super.key,
    required this.title,
    required this.message,
    required this.icon,
    this.color = AppColors.blue,
  });
  final String title;
  final String message;
  final IconData icon;
  final Color color;
  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    margin: const EdgeInsets.only(bottom: 16),
    padding: const EdgeInsets.all(18),
    decoration: BoxDecoration(
      gradient: LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [color.withValues(alpha: .14), Colors.white],
      ),
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: color.withValues(alpha: .28)),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          child: Icon(icon, color: Colors.white, size: 26),
        ),
        const SizedBox(height: 12),
        Text(
          title,
          style: Theme.of(
            context,
          ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        Text(message, style: const TextStyle(height: 1.5)),
      ],
    ),
  );
}

class ScreenPadding extends StatelessWidget {
  const ScreenPadding({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) =>
      Padding(padding: const EdgeInsets.all(16), child: child);
}

class MessageCard extends StatelessWidget {
  const MessageCard({
    super.key,
    required this.message,
    this.icon = Icons.info_outline,
    this.color = AppColors.blue,
  });
  final String message;
  final IconData icon;
  final Color color;
  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.symmetric(vertical: 6),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: AppColors.line),
    ),
    clipBehavior: Clip.antiAlias,
    child: IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(width: 5, color: color),
          Expanded(
            child: Padding(
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(9),
            decoration: BoxDecoration(
              color: color.withValues(alpha: .1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: color),
          ),
          const SizedBox(width: 12),
          Expanded(child: Text(message)),
        ],
      ),
            ),
          ),
        ],
      ),
    ),
  );
}

/// Título de sección con la barra de color de su zona, como los títulos del panel web.
class SectionHeader extends StatelessWidget {
  const SectionHeader(this.title, {super.key, this.color = AppColors.blue});
  final String title;
  final Color color;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 8, bottom: 12),
    child: Row(
      children: [
        Container(width: 5, height: 22, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3))),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            title,
            style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
          ),
        ),
      ],
    ),
  );
}

String formatDate(dynamic value) {
  if (value is! String) return '—';
  final parsed = DateTime.tryParse(value);
  if (parsed == null) return value;
  final local = parsed.toLocal();
  return '${local.day.toString().padLeft(2, '0')}/${local.month.toString().padLeft(2, '0')}/${local.year} '
      '${local.hour.toString().padLeft(2, '0')}:${local.minute.toString().padLeft(2, '0')}';
}

String? validateContactPhone(String? value) {
  final phone = value?.trim() ?? '';
  if (phone.isEmpty) return null;
  final digits = phone.replaceAll(RegExp(r'\D'), '');
  if (!RegExp(r'^\+?[0-9 ()-]{7,20}$').hasMatch(phone) ||
      digits.length < 7 ||
      digits.length > 15) {
    return 'Escribe un teléfono válido o deja el campo vacío';
  }
  return null;
}

/// Franja con los colores de las siete etapas de atención: la firma visual del sistema.
class StageSignature extends StatelessWidget {
  const StageSignature({super.key, this.height = 3, this.gap = 0, this.radius = 0});
  final double height;
  final double gap;
  final double radius;
  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Row(
      children: [
        for (final (index, color) in AppColors.stages.indexed) ...[
          if (index > 0 && gap > 0) SizedBox(width: gap),
          Expanded(
            child: Container(
              height: height,
              decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(radius)),
            ),
          ),
        ],
      ],
    ),
  );
}
