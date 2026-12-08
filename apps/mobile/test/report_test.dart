import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:incidencias_mobile/core/api.dart';
import 'package:incidencias_mobile/core/pending.dart';
import 'package:incidencias_mobile/core/public_favorites.dart';
import 'package:incidencias_mobile/screens/report.dart';
import 'package:shared_preferences/shared_preferences.dart';

class ReportApi extends ApiClient {
  ReportApi() : super(baseUrl: 'http://example.invalid/api/v1');
  Map<String, dynamic>? lastBody;
  String? lastKey;
  bool active = false;
  @override
  bool get signedIn => active;
  void setProfile(String? id, String? phone) {
    active = id != null;
    user = id == null ? null : {'id': id, 'phone': phone};
    notifyListeners();
  }

  @override
  Future<List<Map<String, dynamic>>> list(
    String path, {
    bool auth = false,
  }) async => [
    {'id': 1, 'name': 'Incendio'},
  ];
  @override
  Future<Map<String, dynamic>> submitReport(
    Map<String, dynamic> body,
    String clientRequestId,
  ) async {
    lastBody = body;
    lastKey = clientRequestId;
    return {'id': 'i-1', 'reference': 'AYA-TEST', 'status': 'reported'};
  }
}

class ReportPending implements PendingRepository {
  @override
  Future<List<PendingReport>> all() async => [];
  @override
  Future<void> save(PendingReport report) async {}
  @override
  Future<void> remove(String clientRequestId) async {}
}

Future<void> fillReport(WidgetTester tester) async {
  await tester.tap(find.byType(DropdownButtonFormField<int>));
  await tester.pumpAndSettle();
  await tester.tap(find.text('Incendio').last);
  await tester.pumpAndSettle();
  await tester.enterText(
    find.widgetWithText(TextFormField, 'Describe lo sucedido'),
    'Humo en el mercado',
  );
}

void main() {
  testWidgets(
    'reporte confirmado permite seguimiento y se guarda en favoritos',
    (tester) async {
      SharedPreferences.setMockInitialValues({});
      tester.view.physicalSize = const Size(1000, 1800);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final api = ReportApi();
      final favorites = PublicFavorites();
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: ReportScreen(
              api: api,
              submissions: SubmissionService(api, ReportPending()),
              favorites: favorites,
              locationReader: () async =>
                  LocationFix(-13.1, -74.1, 5, DateTime.utc(2026, 1, 1)),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await fillReport(tester);
      await tester.tap(find.text('Usar mi ubicación'));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Enviar reporte'));
      await tester.tap(find.text('Enviar reporte'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Entendido'));
      await tester.pumpAndSettle();
      expect(
        find.widgetWithText(TextButton, 'Ver el seguimiento de mi reporte'),
        findsOneWidget,
      );
      expect(favorites.contains('i-1'), isTrue);
      final preferences = await SharedPreferences.getInstance();
      expect(preferences.getStringList(PublicFavorites.key), contains('i-1'));
      await tester.pumpWidget(const SizedBox.shrink());
      favorites.dispose();
      api.dispose();
    },
  );

  testWidgets(
    'contacto autocompletado respeta edición tardía y cambio de cuenta',
    (tester) async {
      final api = ReportApi()..setProfile('one', '999111222');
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
      final contact = find.byKey(const Key('contactPhone'));
      expect(
        tester.widget<TextFormField>(contact).controller!.text,
        '999111222',
      );
      await tester.enterText(contact, '');
      api.setProfile('one', '999333444');
      await tester.pumpAndSettle();
      expect(tester.widget<TextFormField>(contact).controller!.text, '');
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Describe lo sucedido'),
        'Borrador',
      );
      api.setProfile('two', '999555666');
      await tester.pumpAndSettle();
      expect(
        tester.widget<TextFormField>(contact).controller!.text,
        '999555666',
      );
      expect(find.text('Borrador'), findsOneWidget);
      api.setProfile(null, null);
      await tester.pumpAndSettle();
      expect(tester.widget<TextFormField>(contact).controller!.text, '');
      api.setProfile('restored', '999777888');
      await tester.pumpAndSettle();
      expect(
        tester.widget<TextFormField>(contact).controller!.text,
        '999777888',
      );
      await tester.pumpWidget(const SizedBox.shrink());
      api.dispose();
    },
  );
  testWidgets('GPS concedido y referencia de calle se envían con la ubicación', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1000, 1800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final api = ReportApi();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ReportScreen(
            api: api,
            submissions: SubmissionService(api, ReportPending()),
            locationReader: () async =>
                LocationFix(-13.1, -74.1, 5, DateTime.utc(2026, 1, 1)),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await fillReport(tester);
    await tester.tap(find.text('Usar mi ubicación'));
    await tester.pumpAndSettle();
    expect(find.byType(AlertDialog), findsNothing);
    expect(find.textContaining('Precisión estimada: 5 m'), findsOneWidget);
    await tester.enterText(
      find.byKey(const Key('locationReference')),
      'Av. Mariscal Cáceres, frente al mercado',
    );
    await tester.enterText(
      find.byKey(const Key('contactPhone')),
      '+51 999 111 222',
    );
    await tester.ensureVisible(find.text('Enviar reporte'));
    await tester.tap(find.text('Enviar reporte'));
    await tester.pumpAndSettle();
    expect(api.lastBody?['location'], containsPair('latitude', -13.1));
    expect(api.lastBody?['location'], containsPair('longitude', -74.1));
    expect(
      api.lastBody?['location'],
      containsPair('reference', 'Av. Mariscal Cáceres, frente al mercado'),
    );
    expect(api.lastBody?['callerContact'], '+51 999 111 222');
    expect(api.lastKey, isNotEmpty);
    // La referencia se muestra en la tarjeta del reporte y en la confirmación.
    expect(find.textContaining('Referencia: AYA-TEST'), findsWidgets);
    expect(
      find.textContaining('El reporte fue recibido correctamente.'),
      findsOneWidget,
    );
    await tester.pumpWidget(const SizedBox.shrink());
    api.dispose();
  });

  testWidgets('GPS denegado deja elegir el punto en el mapa', (tester) async {
    tester.view.physicalSize = const Size(1000, 1800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final api = ReportApi();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ReportScreen(
            api: api,
            submissions: SubmissionService(api, ReportPending()),
            locationReader: () async =>
                throw Exception('Permiso de ubicación denegado'),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Usar mi ubicación'));
    await tester.pumpAndSettle();
    expect(
      find.textContaining('No pudimos obtener tu ubicación'),
      findsOneWidget,
    );
    expect(find.byKey(const Key('latitude')), findsNothing);
    expect(find.byKey(const Key('longitude')), findsNothing);
    await tester.ensureVisible(find.byType(FlutterMap));
    await tester.tap(find.byType(FlutterMap));
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pumpAndSettle();
    expect(find.byType(AlertDialog), findsNothing);
    await fillReport(tester);
    expect(find.text('Punto seleccionado en el mapa'), findsOneWidget);
    await tester.ensureVisible(find.text('Enviar reporte'));
    await tester.tap(find.text('Enviar reporte'));
    await tester.pumpAndSettle();
    expect(api.lastBody?['location'], isNotNull);
    await tester.pumpWidget(const SizedBox.shrink());
    api.dispose();
  });

  testWidgets(
    'el mapa ampliado permite elegir el lugar y volver al formulario',
    (tester) async {
      tester.view.physicalSize = const Size(1000, 1800);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final api = ReportApi();
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: ReportScreen(
              api: api,
              submissions: SubmissionService(api, ReportPending()),
              locationReader: () async => throw Exception('Sin GPS'),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final zoomIn = find.byTooltip('Acercar el mapa');
      await tester.ensureVisible(zoomIn);
      await tester.tap(zoomIn);
      await tester.pumpAndSettle();
      expect(find.byTooltip('Alejar el mapa'), findsOneWidget);

      await tester.tap(find.byTooltip('Ampliar el mapa'));
      await tester.pumpAndSettle();
      expect(find.text('Elegir el lugar'), findsOneWidget);
      expect(find.text('Toca el mapa para elegir'), findsOneWidget);
      await tester.tap(find.byType(FlutterMap).last);
      await tester.pump(const Duration(milliseconds: 350));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Usar este lugar'));
      await tester.pumpAndSettle();

      expect(find.text('Elegir el lugar'), findsNothing);
      expect(find.text('Punto seleccionado en el mapa'), findsOneWidget);
      expect(find.byTooltip('Centrar en el punto elegido'), findsOneWidget);
      await tester.pumpWidget(const SizedBox.shrink());
      api.dispose();
    },
  );
}
