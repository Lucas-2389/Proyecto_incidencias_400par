import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:image_picker/image_picker.dart';
import 'package:latlong2/latlong.dart';
import 'package:path_provider/path_provider.dart';
import 'package:uuid/uuid.dart';

import '../core/api.dart';
import '../core/citizen_error.dart';
import '../core/config.dart';
import '../core/pending.dart';
import '../core/public_favorites.dart';
import '../widgets/common.dart';
import 'mine.dart' show incidentStatus;
import 'public_incident.dart';
import '../core/app_theme.dart';

class LocationFix {
  const LocationFix(
    this.latitude,
    this.longitude,
    this.accuracyMeters,
    this.capturedAt,
  );
  final double latitude;
  final double longitude;
  final double accuracyMeters;
  final DateTime capturedAt;
}

Future<LocationFix> readDeviceLocation() async {
  var permission = await Geolocator.checkPermission();
  if (permission == LocationPermission.denied) {
    permission = await Geolocator.requestPermission();
  }
  if (permission == LocationPermission.denied ||
      permission == LocationPermission.deniedForever) {
    throw Exception(
      'Permiso de ubicación denegado. Puedes marcar el punto en el mapa.',
    );
  }
  final position = await Geolocator.getCurrentPosition(
    locationSettings: const LocationSettings(
      accuracy: LocationAccuracy.high,
      timeLimit: Duration(seconds: 30),
    ),
  );
  return LocationFix(
    position.latitude,
    position.longitude,
    position.accuracy,
    position.timestamp,
  );
}

Future<String?> prepareReportPhoto(ImageSource source) async {
  final image = await ImagePicker().pickImage(
    source: source,
    imageQuality: 85,
    maxWidth: 1920,
    maxHeight: 1920,
  );
  if (image == null) return null;
  final extension = image.path.split('.').last.toLowerCase();
  final stored = File(
    '${(await getApplicationSupportDirectory()).path}/${const Uuid().v4()}.$extension',
  );
  await File(image.path).copy(stored.path);
  return stored.path;
}

class ReportScreen extends StatefulWidget {
  const ReportScreen({
    super.key,
    required this.api,
    required this.submissions,
    this.favorites,
    this.locationReader = readDeviceLocation,
    this.photoPicker = prepareReportPhoto,
  });
  final ApiClient api;
  final SubmissionService submissions;
  final PublicFavorites? favorites;
  final Future<LocationFix> Function() locationReader;
  final Future<String?> Function(ImageSource) photoPicker;
  @override
  State<ReportScreen> createState() => _ReportScreenState();
}

class _ReportScreenState extends State<ReportScreen> {
  final form = GlobalKey<FormState>();
  final map = MapController();
  final mapAnchor = GlobalKey();
  final fieldAnchors = <String, GlobalKey>{};
  GlobalKey anchor(String name) =>
      fieldAnchors.putIfAbsent(name, () => GlobalKey());
  String? firstInvalid;
  final questionsController = ExpansibleController();
  String? invalid(String name, String? message) {
    if (message != null) firstInvalid ??= name;
    return message;
  }

  Future<void> revealProblem(String name) async {
    if (name == 'affectedCount') questionsController.expand();
    await WidgetsBinding.instance.endOfFrame;
    if (!mounted) return;
    final target = name == 'location'
        ? mapAnchor.currentContext
        : anchor(name).currentContext;
    if (target != null && target.mounted) {
      await Scrollable.ensureVisible(
        target,
        duration: const Duration(milliseconds: 300),
        alignment: .1,
      );
    }
  }

  final description = TextEditingController();
  final contactPhone = TextEditingController();
  final locationReference = TextEditingController();
  late Future<List<Map<String, dynamic>>> categories = widget.api.list(
    '/catalog/categories',
  );
  int? categoryId;
  String? categoryCode;
  int? subcategoryId;
  int affectedChoice = -1;
  bool? isConscious;
  bool? isBreathing;
  bool? hasBleeding;
  final affectedCount = TextEditingController();
  Future<List<Map<String, dynamic>>>? subcategories;
  bool get hasTriage =>
      categoryCode == 'medical_emergency' || categoryCode == 'traffic_accident';
  LatLng? point;
  double? accuracy;
  DateTime? capturedAt;
  String? photoPath;
  String? requestId;
  Map<String, dynamic>? receipt;
  String? error;
  String? photoError;
  bool pending = false;
  bool busy = false;
  bool locating = false;
  int locationSelection = 0;
  String? locationError;
  bool contactEdited = false;
  String? contactIdentity;
  @override
  void initState() {
    super.initState();
    widget.api.addListener(syncContact);
    syncContact();
  }

  void syncContact() {
    final identity = widget.api.signedIn
        ? (widget.api.user?['id']?.toString())
        : null;
    if (identity != contactIdentity) {
      contactIdentity = identity;
      contactEdited = false;
      contactPhone.clear();
    }
    if (!contactEdited) {
      contactPhone.text = identity == null
          ? ''
          : widget.api.user?['phone']?.toString() ?? '';
    }
  }

  @override
  void dispose() {
    widget.api.removeListener(syncContact);
    description.dispose();
    contactPhone.dispose();
    locationReference.dispose();
    affectedCount.dispose();
    questionsController.dispose();
    map.dispose();
    super.dispose();
  }

  void clearTriage() {
    subcategoryId = null;
    affectedChoice = -1;
    affectedCount.clear();
    isConscious = null;
    isBreathing = null;
    hasBleeding = null;
    subcategories = null;
  }

  void loadSubcategories() {
    subcategories = widget.api.list(
      '/catalog/categories/$categoryId/subcategories',
    );
    // El builder se suscribe en el siguiente frame, incluso si la consulta falla inmediatamente.
    subcategories!.ignore();
  }

  Widget observation(
    String field,
    String question,
    bool? value,
    ValueChanged<bool?> change,
  ) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(question, style: Theme.of(context).textTheme.titleSmall),
      Wrap(
        spacing: 8,
        children: [
          for (final option in <bool?>[true, false, null])
            ChoiceChip(
              key: Key('$field-$option'),
              label: Text(
                option == null
                    ? 'No sé'
                    : option
                    ? 'Sí'
                    : 'No',
              ),
              selected: value == option,
              onSelected: busy ? null : (_) => setState(() => change(option)),
            ),
        ],
      ),
      const SizedBox(height: 12),
    ],
  );

  Widget triageBlock() => Card(
    key: const Key('samuTriage'),
    child: ExpansionTile(
      controller: questionsController,
      title: const Text('Preguntas opcionales'),
      maintainState: true,
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Ayúdanos a conocer lo ocurrido',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const Text('Opcional. Responde lo que sepas.'),
              const SizedBox(height: 16),
              FutureBuilder<List<Map<String, dynamic>>>(
                key: ValueKey('subcategories-$categoryId'),
                future: subcategories,
                builder: (context, snapshot) {
                  if (snapshot.hasError) {
                    return TextButton(
                      onPressed: () => setState(loadSubcategories),
                      child: const Text('No se cargaron subtipos. Reintentar'),
                    );
                  }
                  if (!snapshot.hasData) return const LinearProgressIndicator();
                  final options = snapshot.data!
                      .where(
                        (item) =>
                            item['categoryId'] == categoryId &&
                            item['active'] != false,
                      )
                      .toList();
                  if (options.isEmpty) {
                    return const Text(
                      'Sin subtipos disponibles. Puedes continuar.',
                    );
                  }
                  return DropdownButtonFormField<int>(
                    key: ValueKey('subcategory-$categoryId'),
                    initialValue: subcategoryId,
                    isExpanded: true,
                    decoration: const InputDecoration(
                      labelText: 'Subtipo (opcional)',
                    ),
                    items: [
                      const DropdownMenuItem<int>(
                        value: null,
                        child: Text('No sé'),
                      ),
                      ...options.map(
                        (item) => DropdownMenuItem(
                          value: item['id'] as int,
                          child: Text(item['name'] as String),
                        ),
                      ),
                    ],
                    onChanged: busy
                        ? null
                        : (value) => setState(() => subcategoryId = value),
                  );
                },
              ),
              const SizedBox(height: 16),
              DropdownButtonFormField<int>(
                key: ValueKey('affectedChoice-$categoryId'),
                initialValue: affectedChoice,
                isExpanded: true,
                decoration: const InputDecoration(
                  labelText: 'Personas afectadas',
                ),
                items: [
                  for (final count in [-1, 0, 1, 2, 3])
                    DropdownMenuItem(
                      value: count,
                      child: Text(
                        count == -1
                            ? 'No sé'
                            : count == 3
                            ? '3 o más'
                            : '$count',
                      ),
                    ),
                ],
                onChanged: busy
                    ? null
                    : (value) => setState(() {
                        affectedChoice = value ?? -1;
                        affectedCount.clear();
                      }),
              ),
              if (affectedChoice == 3)
                Padding(
                  padding: const EdgeInsets.only(top: 12),
                  child: KeyedSubtree(
                    key: anchor('affectedCount'),
                    child: TextFormField(
                      key: const Key('affectedCount'),
                      controller: affectedCount,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(
                        labelText: 'Cantidad exacta de afectados',
                      ),
                      validator: (value) {
                        final count = int.tryParse(value?.trim() ?? '');
                        if (count == null ||
                            count < 3 ||
                            count > 9007199254740991) {
                          return invalid(
                            'affectedCount',
                            'Escribe una cantidad de 3 o más',
                          );
                        }
                        return null;
                      },
                    ),
                  ),
                ),
              const SizedBox(height: 16),
              const Text(
                'Sobre la persona principal. Si hay varias, indica en la descripción a quién te refieres.',
              ),
              const SizedBox(height: 12),
              observation(
                'isConscious',
                '¿Está consciente?',
                isConscious,
                (value) => isConscious = value,
              ),
              observation(
                'isBreathing',
                '¿Está respirando?',
                isBreathing,
                (value) => isBreathing = value,
              ),
              observation(
                'hasBleeding',
                '¿Tiene sangrado?',
                hasBleeding,
                (value) => hasBleeding = value,
              ),
            ],
          ),
        ),
      ],
    ),
  );

  void choosePoint(LatLng selected, {double? accuracyMeters, DateTime? at}) {
    if (selected.latitude < -90 ||
        selected.latitude > 90 ||
        selected.longitude < -180 ||
        selected.longitude > 180) {
      return;
    }
    setState(() {
      point = selected;
      accuracy = accuracyMeters;
      capturedAt = at;
    });
    map.move(selected, 15);
    unawaited(describeReportPoint(selected));
  }

  Future<void> describeReportPoint(LatLng selected) async {
    try {
      final result = await widget.api.request(
        'GET',
        '/territory/resolve?latitude=${selected.latitude}&longitude=${selected.longitude}',
        auth: false,
      );
      if (!mounted || point != selected) return;
      final district = result['district']?['name'];
      confirmAction(
        district == null
            ? 'Distrito pendiente de confirmar. Completa calle, avenida y referencia.'
            : 'Lugar seleccionado: $district. Completa calle, avenida y número si lo conoces.',
      );
    } catch (_) {
      if (mounted)
        confirmAction(
          'Completa la calle, avenida y referencia del punto seleccionado.',
        );
    }
  }

  Future<void> openFullMap() async {
    final selected = await Navigator.of(context).push<LatLng>(
      MaterialPageRoute(builder: (_) => _FullMapPicker(initial: point)),
    );
    if (selected != null && mounted) chooseManualPoint(selected);
  }

  void chooseManualPoint(LatLng selected) {
    locationSelection++;
    setState(() {
      locating = false;
      locationError = null;
    });
    choosePoint(selected);
  }

  void confirmAction(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> locate() async {
    FocusScope.of(context).unfocus();
    final request = ++locationSelection;
    setState(() {
      locating = true;
      locationError = null;
    });
    try {
      final position = await widget.locationReader();
      if (!mounted || request != locationSelection) return;
      choosePoint(
        LatLng(position.latitude, position.longitude),
        accuracyMeters: position.accuracyMeters,
        at: position.capturedAt,
      );
      confirmAction(
        'Ubicación obtenida. Revisa el punto del mapa antes de enviar.',
      );
      final mapContext = mapAnchor.currentContext;
      if (mapContext != null) {
        unawaited(
          Scrollable.ensureVisible(
            mapContext,
            duration: const Duration(milliseconds: 250),
            alignmentPolicy: ScrollPositionAlignmentPolicy.keepVisibleAtEnd,
          ),
        );
      }
    } catch (_) {
      if (!mounted || request != locationSelection) return;
      setState(
        () => locationError =
            'No pudimos obtener tu ubicación. Toca el mapa para marcar el lugar.',
      );
    } finally {
      if (mounted && request == locationSelection) {
        setState(() => locating = false);
      }
    }
  }

  Future<void> pickPhoto(ImageSource source) async {
    try {
      final path = await widget.photoPicker(source);
      if (path == null) return;
      if (mounted) {
        setState(() {
          photoPath = path;
          photoError = null;
        });
        confirmAction('Foto adjuntada. Se enviará junto con el reporte.');
      }
    } catch (issue) {
      if (mounted) {
        setState(() => error = citizenError(issue));
        confirmAction(
          'No se pudo adjuntar la foto. Intenta elegirla de nuevo.',
        );
      }
    }
  }

  Future<void> submit() async {
    firstInvalid = null;
    if (!form.currentState!.validate()) {
      await revealProblem(firstInvalid!);
      confirmAction('Revisa los campos obligatorios antes de enviar.');
      return;
    }
    if (point == null || categoryId == null) {
      await revealProblem(categoryId == null ? 'category' : 'location');
      setState(() => error = 'Selecciona categoría y ubicación.');
      confirmAction('Selecciona la categoría y marca el lugar del reporte.');
      return;
    }
    setState(() {
      busy = true;
      error = null;
      pending = false;
      receipt = null;
      photoError = null;
    });
    requestId ??= const Uuid().v4();
    final report = PendingReport(
      clientRequestId: requestId!,
      photoPath: photoPath,
      body: {
        'categoryId': categoryId,
        'description': description.text.trim(),
        if (hasTriage) ...{
          'subcategoryId': subcategoryId,
          'affectedPeople': affectedChoice == -1
              ? null
              : affectedChoice == 3
              ? int.parse(affectedCount.text.trim())
              : affectedChoice,
          'isConscious': isConscious,
          'isBreathing': isBreathing,
          'hasBleeding': hasBleeding,
        },
        if (contactPhone.text.trim().isNotEmpty)
          'callerContact': contactPhone.text.trim(),
        'location': {
          'latitude': point!.latitude,
          'longitude': point!.longitude,
          if (accuracy != null) 'accuracyMeters': accuracy,
          if (capturedAt != null)
            'capturedAt': capturedAt!.toUtc().toIso8601String(),
          if (locationReference.text.trim().isNotEmpty)
            'reference': locationReference.text.trim(),
        },
      },
    );
    try {
      final result = await widget.submissions.submit(report);
      if (!mounted) return;
      setState(() {
        receipt = result.receipt;
        pending = result.pending;
        photoError = result.photoError;
        busy = false;
        requestId = null;
        if (result.pending || result.receipt != null) {
          form.currentState?.reset();
          description.clear();
          contactPhone.clear();
          contactEdited = false;
          syncContact();
          categoryId = null;
          categoryCode = null;
          clearTriage();
          point = null;
          locationReference.clear();
          accuracy = null;
          capturedAt = null;
        }
        if (result.pending || result.receipt != null) photoPath = null;
      });
      final id = result.receipt?['id'] as String?;
      if (id != null) {
        await widget.favorites?.setSaved(id, true);
        if (!mounted) return;
      }
      confirmAction(
        result.pending
            ? 'Reporte pendiente de conexión. Todavía no llegó a la central.'
            : result.photoError != null
            ? 'Reporte recibido por la central. La fotografía está pendiente.'
            : 'Reporte recibido por la central correctamente.',
      );
      if (mounted) {
        await showDialog<void>(
          context: context,
          builder: (context) => AlertDialog(
            title: Text(result.pending ? 'Envío pendiente' : 'Reporte enviado'),
            content: Text(
              result.pending
                  ? 'Todavía no fue recibido. Se reintentará sin crear otro reporte.'
                  : 'Referencia: ${result.receipt?['reference'] ?? ''}\n${result.photoError == null ? 'El reporte fue recibido correctamente.' : 'El reporte fue recibido; la fotografía sigue pendiente.'}',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: const Text('Entendido'),
              ),
            ],
          ),
        );
      }
    } catch (issue) {
      if (mounted) {
        setState(() {
          error = citizenError(issue);
          busy = false;
        });
        confirmAction(citizenError(issue));
      }
    }
  }

  Future<void> retryPhoto() async {
    if (receipt == null) return;
    try {
      final queued = (await widget.submissions.repository.all())
          .where((item) => item.receipt?['id'] == receipt!['id'])
          .toList();
      if (queued.isEmpty) return;
      final result = await widget.submissions.submit(queued.first);
      if (mounted) {
        setState(() {
          photoError = result.photoError;
        });
      }
    } catch (issue) {
      if (mounted) setState(() => photoError = citizenError(issue));
    }
  }

  @override
  Widget build(BuildContext context) => ListView(
    keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
    physics: const AlwaysScrollableScrollPhysics(),
    children: [
      ScreenPadding(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const ScreenIntro(
              title: 'Nuevo reporte',
              message:
                  'Cuéntanos qué ocurre y confirma el punto exacto antes de enviar. No necesitas iniciar sesión.',
              icon: Icons.add_location_alt_outlined,
            ),
            _ReportProgress(
              steps: [
                (
                  'Qué',
                  receipt != null ||
                      (categoryId != null &&
                          description.text.trim().isNotEmpty),
                ),
                ('Dónde', receipt != null || point != null),
                ('Envío', receipt != null),
              ],
            ),
            if (pending)
              const MessageCard(
                icon: Icons.wifi_off,
                message:
                    'Pendiente de envío. Aún no fue recibido por la institución. Se reintentará con el mismo identificador.',
              ),
            if (receipt != null)
              Card(
                color: const Color(0xFFE3F5EB),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Reporte confirmado',
                        style: TextStyle(fontWeight: FontWeight.bold),
                      ),
                      Text('Referencia: ${receipt!['reference']}'),
                      Text('Estado: ${incidentStatus(receipt!['status'])}'),
                      if (receipt!['id'] != null &&
                          widget.favorites != null) ...[
                        TextButton(
                          onPressed: () async {
                            final id = receipt!['id'] as String;
                            final options = await categories;
                            if (!mounted) return;
                            await showModalBottomSheet<void>(
                              context: context,
                              isScrollControlled: true,
                              isDismissible: true,
                              enableDrag: true,
                              showDragHandle: true,
                              constraints: BoxConstraints(
                                maxHeight:
                                    MediaQuery.sizeOf(context).height * 0.75,
                              ),
                              builder: (_) => PublicIncidentSheet(
                                api: widget.api,
                                id: id,
                                categories: options,
                                favorites: widget.favorites!,
                              ),
                            );
                          },
                          child: const Text('Ver el seguimiento de mi reporte'),
                        ),
                        const Text(
                          'Puedes consultarlo en Mis reportes enviados desde Inicio para ver cuándo lo atienden.',
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            if (photoError != null)
              Column(
                children: [
                  MessageCard(
                    icon: Icons.photo_outlined,
                    message:
                        'Reporte confirmado; la foto aún no se envió. $photoError',
                  ),
                  TextButton(
                    onPressed: retryPhoto,
                    child: const Text('Reintentar foto'),
                  ),
                ],
              ),
            if (error != null)
              MessageCard(icon: Icons.error_outline, message: error!),
            Form(
              key: form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const SizedBox(height: 18),
                  const SectionHeader('1 · ¿Qué pasó?'),
                  FutureBuilder<List<Map<String, dynamic>>>(
                    future: categories,
                    builder: (context, snapshot) {
                      if (snapshot.hasError) {
                        return TextButton(
                          onPressed: () => setState(
                            () => categories = widget.api.list(
                              '/catalog/categories',
                            ),
                          ),
                          child: const Text(
                            'No se cargaron categorías. Reintentar',
                          ),
                        );
                      }
                      return KeyedSubtree(
                        key: anchor('category'),
                        child: DropdownButtonFormField<int>(
                          key: const Key('reportCategory'),
                          menuMaxHeight: 320,
                          initialValue: categoryId,
                          isExpanded: true,
                          decoration: const InputDecoration(
                            labelText: 'Categoría',
                          ),
                          items: (snapshot.data ?? [])
                              .map(
                                (item) => DropdownMenuItem(
                                  value: item['id'] as int,
                                  child: Text(item['name'] as String),
                                ),
                              )
                              .toList(),
                          onChanged: busy
                              ? null
                              : (value) => setState(() {
                                  if (value == categoryId) return;
                                  categoryId = value;
                                  categoryCode =
                                      snapshot.data?.firstWhere(
                                            (item) => item['id'] == value,
                                          )['code']
                                          as String?;
                                  clearTriage();
                                  if (hasTriage) loadSubcategories();
                                }),
                          validator: (value) => invalid(
                            'category',
                            value == null ? 'Elige una categoría' : null,
                          ),
                        ),
                      );
                    },
                  ),
                  const SizedBox(height: 12),
                  if (hasTriage) triageBlock(),
                  KeyedSubtree(
                    key: anchor('description'),
                    child: TextFormField(
                      controller: description,
                      onChanged: (_) => setState(() {}),
                      maxLines: 3,
                      maxLength: 2000,
                      decoration: const InputDecoration(
                        labelText: 'Describe lo sucedido',
                        border: OutlineInputBorder(),
                      ),
                      validator: (value) => invalid(
                        'description',
                        value == null || value.trim().isEmpty
                            ? 'Describe lo sucedido'
                            : null,
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  KeyedSubtree(
                    key: anchor('phone'),
                    child: TextFormField(
                      key: const Key('contactPhone'),
                      controller: contactPhone,
                      onChanged: (_) => contactEdited = true,
                      keyboardType: TextInputType.phone,
                      autofillHints: const [AutofillHints.telephoneNumber],
                      maxLength: 20,
                      decoration: const InputDecoration(
                        labelText: 'Teléfono (opcional)',
                        hintText: 'Para que la central pueda llamarte',
                        helperText: 'Solo lo verá el personal autorizado.',
                        border: OutlineInputBorder(),
                        prefixIcon: Icon(Icons.phone_outlined),
                      ),
                      validator: (value) {
                        final phone = value?.trim() ?? '';
                        if (phone.isEmpty) return null;
                        final digits = phone.replaceAll(RegExp(r'\D'), '');
                        if (!RegExp(r'^\+?[0-9 ()-]{7,20}$').hasMatch(phone) ||
                            digits.length < 7 ||
                            digits.length > 15) {
                          return invalid(
                            'phone',
                            'Escribe un teléfono válido o deja el campo vacío',
                          );
                        }
                        return null;
                      },
                    ),
                  ),
                  const SizedBox(height: 20),
                  const SectionHeader(
                    '2 · ¿Dónde ocurrió?',
                    color: AppColors.map,
                  ),
                  TextFormField(
                    key: const Key('locationReference'),
                    controller: locationReference,
                    maxLength: 500,
                    decoration: const InputDecoration(
                      labelText: 'Referencia (opcional)',
                      hintText: 'Calle, avenida, mercado o punto cercano',
                      border: OutlineInputBorder(),
                      prefixIcon: Icon(Icons.signpost_outlined),
                    ),
                    textCapitalization: TextCapitalization.sentences,
                    onChanged: (_) => setState(() {}),
                  ),
                  const SizedBox(height: 4),
                  const SizedBox(height: 8),
                  OutlinedButton.icon(
                    onPressed: locating ? null : locate,
                    icon: const Icon(Icons.my_location),
                    label: Text(
                      locating ? 'Buscando ubicación…' : 'Usar mi ubicación',
                    ),
                  ),
                  const Padding(
                    padding: EdgeInsets.only(top: 6),
                    child: Text(
                      'O toca el mapa para marcar el lugar. Usa + y − para acercar o alejar, o amplía el mapa para moverlo con un dedo.',
                      style: TextStyle(fontSize: 13, color: Color(0xFF526B76)),
                    ),
                  ),
                  if (locationError != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(locationError!),
                    ),
                  if (point == null && locationError == null)
                    const Padding(
                      padding: EdgeInsets.only(top: 8),
                      child: Text(
                        'Toca el mapa para elegir dónde ocurrió el hecho.',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF0E7774),
                        ),
                      ),
                    )
                  else if (point != null)
                    Card(
                      margin: const EdgeInsets.only(top: 8),
                      color: const Color(0xFFE8F5F2),
                      child: ListTile(
                        dense: true,
                        leading: const Icon(
                          Icons.location_on,
                          color: Color(0xFF0E7774),
                        ),
                        title: Text(
                          locationReference.text.trim().isEmpty
                              ? 'Punto seleccionado en el mapa'
                              : locationReference.text.trim(),
                        ),
                        subtitle: Text(
                          accuracy == null
                              ? 'Ubicación lista para enviar'
                              : 'Precisión estimada: ${accuracy!.toStringAsFixed(0)} m · ${formatDate(capturedAt?.toIso8601String())}',
                        ),
                      ),
                    ),
                  const SizedBox(height: 8),
                  SizedBox(
                    key: mapAnchor,
                    height: 280,
                    child: _ReportPointMap(
                      controller: map,
                      point: point,
                      onSelect: chooseManualPoint,
                      onExpand: openFullMap,
                    ),
                  ),
                  const SizedBox(height: 20),
                  const SectionHeader(
                    '3 · Foto (opcional)',
                    color: AppColors.info,
                  ),
                  if (photoPath != null) ...[
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Image.file(
                        File(photoPath!),
                        height: 180,
                        width: double.infinity,
                        fit: BoxFit.contain,
                        semanticLabel: 'Foto adjunta al reporte',
                      ),
                    ),
                    const Text('Foto lista para adjuntar al reporte'),
                    TextButton.icon(
                      onPressed: busy
                          ? null
                          : () => setState(() {
                              photoPath = null;
                              photoError = null;
                            }),
                      icon: const Icon(Icons.delete_outline),
                      label: const Text('Quitar foto'),
                    ),
                  ],
                  OutlinedButton.icon(
                    onPressed: () => showModalBottomSheet<void>(
                      context: context,
                      builder: (context) => SafeArea(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            ListTile(
                              leading: const Icon(Icons.photo_library_outlined),
                              title: const Text('Elegir de galería'),
                              onTap: () {
                                Navigator.pop(context);
                                pickPhoto(ImageSource.gallery);
                              },
                            ),
                            ListTile(
                              leading: const Icon(Icons.camera_alt_outlined),
                              title: const Text('Tomar foto'),
                              onTap: () {
                                Navigator.pop(context);
                                pickPhoto(ImageSource.camera);
                              },
                            ),
                          ],
                        ),
                      ),
                    ),
                    icon: const Icon(Icons.add_a_photo_outlined),
                    label: Text(
                      photoPath == null ? 'Adjuntar foto' : 'Cambiar foto',
                    ),
                  ),
                  const Text(
                    'La foto es opcional. Puedes tomarla y enviar tu reporte sin iniciar sesión.',
                    style: TextStyle(fontSize: 12),
                  ),
                  const SizedBox(height: 18),
                  FilledButton.icon(
                    onPressed: busy ? null : submit,
                    icon: const Icon(Icons.send_outlined),
                    label: Text(busy ? 'Enviando…' : 'Enviar reporte'),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    ],
  );
}

class _ReportPointMap extends StatelessWidget {
  const _ReportPointMap({
    required this.controller,
    required this.point,
    required this.onSelect,
    this.onExpand,
    this.fullInteraction = false,
  });

  final MapController controller;
  final LatLng? point;
  final ValueChanged<LatLng> onSelect;

  /// Abre el mapa a pantalla completa; solo se muestra en el mapa del formulario.
  final VoidCallback? onExpand;

  /// En pantalla completa un dedo mueve el mapa; en el formulario, un dedo desplaza la pantalla.
  final bool fullInteraction;

  void _zoom(double delta) {
    final camera = controller.camera;
    controller.move(camera.center, (camera.zoom + delta).clamp(5, 19));
  }

  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(12),
    child: Stack(
      children: [
        _map(),
        Positioned(
          right: 8,
          bottom: 28,
          child: Column(
            children: [
              _MapButton(
                icon: Icons.add,
                tooltip: 'Acercar el mapa',
                onPressed: () => _zoom(1),
              ),
              const SizedBox(height: 6),
              _MapButton(
                icon: Icons.remove,
                tooltip: 'Alejar el mapa',
                onPressed: () => _zoom(-1),
              ),
              if (point != null) ...[
                const SizedBox(height: 6),
                _MapButton(
                  icon: Icons.center_focus_strong,
                  tooltip: 'Centrar en el punto elegido',
                  onPressed: () => controller.move(
                    point!,
                    controller.camera.zoom < 15 ? 16 : controller.camera.zoom,
                  ),
                ),
              ],
            ],
          ),
        ),
        if (onExpand != null)
          Positioned(
            right: 8,
            top: 8,
            child: _MapButton(
              icon: Icons.open_in_full,
              tooltip: 'Ampliar el mapa',
              onPressed: onExpand!,
            ),
          ),
      ],
    ),
  );

  Widget _map() => FlutterMap(
    mapController: controller,
    options: MapOptions(
      initialCenter: point ?? const LatLng(-13.16, -74.22),
      initialZoom: point == null ? 13 : 15,
      minZoom: 5,
      maxZoom: 19,
      onTap: (_, location) => onSelect(location),
      interactionOptions: InteractionOptions(
        flags: fullInteraction
            ? InteractiveFlag.all & ~InteractiveFlag.rotate
            : InteractiveFlag.pinchZoom |
                  InteractiveFlag.pinchMove |
                  InteractiveFlag.doubleTapZoom,
      ),
    ),
    children: [
      TileLayer(
        urlTemplate: AppConfig.tileUrl,
        userAgentPackageName: 'org.incidencias.mobile',
      ),
      if (point != null)
        MarkerLayer(
          markers: [
            Marker(
              point: point!,
              width: 42,
              height: 42,
              // La punta del pin señala el lugar elegido.
              alignment: Alignment.topCenter,
              child: const Icon(Icons.location_on, color: Colors.red, size: 42),
            ),
          ],
        ),
      const RichAttributionWidget(
        attributions: [TextSourceAttribution('© OpenStreetMap contributors')],
      ),
    ],
  );
}

class _MapButton extends StatelessWidget {
  const _MapButton({
    required this.icon,
    required this.tooltip,
    required this.onPressed,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => Material(
    color: Colors.white,
    elevation: 3,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
    child: IconButton(
      icon: Icon(icon, color: AppColors.report),
      tooltip: tooltip,
      onPressed: onPressed,
      constraints: const BoxConstraints.tightFor(width: 48, height: 48),
    ),
  );
}

/// Mapa a pantalla completa para elegir el lugar con todos los gestos (mover, acercar y alejar).
class _FullMapPicker extends StatefulWidget {
  const _FullMapPicker({required this.initial});
  final LatLng? initial;

  @override
  State<_FullMapPicker> createState() => _FullMapPickerState();
}

class _FullMapPickerState extends State<_FullMapPicker> {
  final controller = MapController();
  late LatLng? selected = widget.initial;

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Elegir el lugar')),
    body: Column(
      children: [
        Container(
          width: double.infinity,
          color: const Color(0xFFE8F5F2),
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
          child: const Text(
            'Mueve el mapa con un dedo, acerca con dos dedos o con los botones + y −, y toca el lugar donde ocurrió el hecho.',
            style: TextStyle(fontSize: 13),
          ),
        ),
        Expanded(
          child: _ReportPointMap(
            controller: controller,
            point: selected,
            fullInteraction: true,
            onSelect: (location) => setState(() => selected = location),
          ),
        ),
      ],
    ),
    bottomNavigationBar: SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
        child: FilledButton.icon(
          onPressed: selected == null
              ? null
              : () => Navigator.pop(context, selected),
          icon: const Icon(Icons.check),
          label: Text(
            selected == null ? 'Toca el mapa para elegir' : 'Usar este lugar',
          ),
        ),
      ),
    ),
  );
}

/// Avance del reporte en pasos obligatorios: una barra por paso, verde cuando está completo.
class _ReportProgress extends StatelessWidget {
  const _ReportProgress({required this.steps});
  final List<(String, bool)> steps;
  @override
  Widget build(BuildContext context) {
    final done = steps.where((step) => step.$2).length;
    return Semantics(
      label: 'Avance del reporte: $done de ${steps.length} pasos completos',
      child: ExcludeSemantics(
        child: Row(
          children: [
            for (final (index, (label, complete)) in steps.indexed) ...[
              if (index > 0) const SizedBox(width: 6),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AnimatedContainer(
                      duration: const Duration(milliseconds: 250),
                      height: 6,
                      decoration: BoxDecoration(
                        color: complete
                            ? AppColors.stages.last
                            : AppColors.line,
                        borderRadius: BorderRadius.circular(3),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      '${index + 1}. $label',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: complete
                            ? FontWeight.w800
                            : FontWeight.w500,
                        color: complete
                            ? AppColors.stages.last
                            : const Color(0xFF526B76),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
