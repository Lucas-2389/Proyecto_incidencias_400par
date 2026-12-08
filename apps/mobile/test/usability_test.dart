import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:incidencias_mobile/app.dart';
import 'package:incidencias_mobile/core/api.dart';
import 'package:incidencias_mobile/core/citizen_error.dart';
import 'package:incidencias_mobile/core/pending.dart';
import 'package:incidencias_mobile/core/public_favorites.dart';
import 'package:incidencias_mobile/screens/public_incident.dart';
import 'package:incidencias_mobile/screens/report.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'report_test.dart' show ReportApi, ReportPending, fillReport;
import 'triage_test.dart' show TriageApi;

class UsabilityApi extends TriageApi {
  @override
  Future<List<Map<String, dynamic>>> list(String path, {bool auth = false}) =>
      path.startsWith('/catalog/categories')
          ? super.list(path, auth: auth)
          : Future.value([]);

  @override
  Future<dynamic> request(String method, String path, {Object? body,
      bool auth = true, bool retry = true, Map<String, String>? headers}) async =>
      {'features': []};
}

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  test('los errores explican cómo reintentar sin mostrar excepciones', () {
    expect(citizenError(const SocketException('secret')), contains('conexión'));
    expect(citizenError(TimeoutException('secret')), contains('tardando'));
    expect(
      citizenError(ApiException(422, 'Revisa la descripción')),
      contains('Revisa la descripción'),
    );
    for (final issue in [Exception('secret'), ApiException(500, 'secret')]) {
      expect(citizenError(issue), isNot(contains('secret')));
      expect(citizenError(issue), contains('Inténtalo de nuevo'));
    }
  });

  testWidgets('Inicio abre los reportes guardados sin pedir una cuenta', (
    tester,
  ) async {
    await tester.pumpWidget(
      IncidenciasApp(
        api: ReportApi(),
        pending: ReportPending(),
        watchConnectivity: false,
      ),
    );
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Mis reportes enviados'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Mis reportes enviados'));
    await tester.pumpAndSettle();
    expect(find.byType(PublicFavoritesScreen), findsOneWidget);
    await tester.pumpWidget(const SizedBox.shrink());
  });

  testWidgets(
    'el borrador conserva categoría y descripción al cambiar de pestaña',
    (tester) async {
      await tester.pumpWidget(
        IncidenciasApp(
          api: UsabilityApi(),
          pending: ReportPending(),
          watchConnectivity: false,
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Reportar').last);
      await tester.pumpAndSettle();
      await fillReport(tester);
      final state = tester.state(find.byType(ReportScreen));
      for (final label in ['Contactos', 'Mapa', 'Inicio']) {
        await tester.tap(find.text(label).last);
        await tester.pumpAndSettle();
        await tester.tap(find.text('Reportar').last);
        await tester.pumpAndSettle();
        expect(tester.state(find.byType(ReportScreen)), same(state));
        expect(find.text('Humo en el mercado'), findsOneWidget);
        expect(find.text('Incendio'), findsOneWidget);
      }
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );

  testWidgets('foto opcional no reduce avance y se puede quitar', (
    tester,
  ) async {
    final directory = Directory.systemTemp.createTempSync('report-photo-');
    addTearDown(() => directory.deleteSync(recursive: true));
    final photo = File('${directory.path}/photo.png');
    photo.writeAsBytesSync(
      base64Decode(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
      ),
    );
    final api = ReportApi();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ReportScreen(
            api: api,
            submissions: SubmissionService(api, ReportPending()),
            favorites: PublicFavorites(),
            photoPicker: (_) async => photo.path,
            locationReader: () async =>
                LocationFix(-13.1, -74.1, 5, DateTime.utc(2026)),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await fillReport(tester);
    await tester.ensureVisible(find.text('Usar mi ubicación'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Usar mi ubicación'));
    await tester.pumpAndSettle();
    final progress = find.byWidgetPredicate(
      (widget) =>
          widget is Semantics &&
          widget.properties.label ==
              'Avance del reporte: 2 de 3 pasos completos',
    );
    expect(progress, findsOneWidget);
    await tester.ensureVisible(find.text('Adjuntar foto'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Adjuntar foto'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Elegir de galería'));
    await tester.pumpAndSettle();
    expect(
      find.byWidgetPredicate(
        (widget) =>
            widget is Image &&
            widget.semanticLabel == 'Foto adjunta al reporte',
      ),
      findsOneWidget,
    );
    expect(progress, findsOneWidget);
    await tester.ensureVisible(find.text('Quitar foto'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Quitar foto'));
    await tester.pumpAndSettle();
    expect(find.text('Quitar foto'), findsNothing);
    expect(find.text('Adjuntar foto'), findsOneWidget);
    expect(progress, findsOneWidget);
    await tester.pumpWidget(const SizedBox.shrink());
  });

  testWidgets('Enviar muestra el primer campo inválido', (tester) async {
    final api = ReportApi();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ReportScreen(
            api: api,
            submissions: SubmissionService(api, ReportPending()),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Enviar reporte'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Enviar reporte'));
    await tester.pumpAndSettle();
    expect(find.text('Elige una categoría').hitTestable(), findsOneWidget);
    expect(api.lastBody, isNull);
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
