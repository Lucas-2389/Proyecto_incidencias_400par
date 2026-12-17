import 'package:flutter/material.dart';
import 'dart:typed_data';

import '../core/api.dart';
import '../widgets/common.dart';

class MineScreen extends StatefulWidget {
  const MineScreen({super.key, required this.api});
  final ApiClient api;
  @override
  State<MineScreen> createState() => _MineScreenState();
}

class _MineScreenState extends State<MineScreen> {
  Future<List<Map<String, dynamic>>>? reports;
  Future<List<Map<String, dynamic>>>? notices;
  @override
  void initState() {
    super.initState();
    refresh();
  }

  Future<void> refresh() async {
    if (!widget.api.signedIn) {
      return;
    }
    setState(() {
      reports = widget.api.list('/incidents/mine', auth: true);
      notices = widget.api.list('/notifications/mine', auth: true);
    });
    try {
      await Future.wait([reports!, notices!]);
    } catch (_) {
      /* Los builders muestran el error. */
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.api.signedIn) {
      return const ScreenPadding(
        child: MessageCard(
          message:
              'Inicia sesión en Perfil para ver solo tus reportes y notificaciones. Los reportes de invitado no muestran historial privado.',
          icon: Icons.lock_outline,
        ),
      );
    }
    return RefreshIndicator(
      onRefresh: refresh,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          ScreenPadding(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Mis reportes',
                  style: Theme.of(context).textTheme.headlineSmall,
                ),
                FutureBuilder<List<Map<String, dynamic>>>(
                  future: reports,
                  builder: (context, snapshot) {
                    if (snapshot.connectionState != ConnectionState.done)
                      return const Center(child: CircularProgressIndicator());
                    if (snapshot.hasError)
                      return MessageCard(
                        message:
                            'No se pudieron cargar los reportes: ${snapshot.error}',
                      );
                    if (!snapshot.hasData)
                      return const Center(child: CircularProgressIndicator());
                    if (snapshot.data!.isEmpty)
                      return const MessageCard(
                        message: 'Aún no tienes reportes confirmados.',
                      );
                    return Column(
                      children: snapshot.data!
                          .map(
                            (item) => Card(
                              child: ListTile(
                                title: Text(
                                  item['reference']?.toString() ?? 'Reporte',
                                ),
                                subtitle: Text(
                                  '${incidentStatus(item['status'])} · ${formatDate(item['createdAt'])}',
                                ),
                                trailing: const Icon(Icons.chevron_right),
                                onTap: () => Navigator.push(
                                  context,
                                  MaterialPageRoute<void>(
                                    builder: (_) => ReportDetail(
                                      api: widget.api,
                                      id: item['id'] as String,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          )
                          .toList(),
                    );
                  },
                ),
                const SizedBox(height: 20),
                Text(
                  'Notificaciones',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                FutureBuilder<List<Map<String, dynamic>>>(
                  future: notices,
                  builder: (context, snapshot) {
                    if (snapshot.connectionState != ConnectionState.done)
                      return const Center(child: CircularProgressIndicator());
                    if (snapshot.hasError)
                      return MessageCard(
                        message:
                            'No se pudieron cargar avisos: ${snapshot.error}',
                      );
                    if (!snapshot.hasData)
                      return const Center(child: CircularProgressIndicator());
                    if (snapshot.data!.isEmpty)
                      return const MessageCard(
                        message: 'Aún no tienes notificaciones',
                      );
                    return Column(
                      children: snapshot.data!
                          .map(
                            (item) => Card(
                              child: ListTile(
                                leading: Icon(
                                  item['readAt'] == null
                                      ? Icons.notifications_active_outlined
                                      : Icons.notifications_none,
                                ),
                                title: Text(item['title'] as String),
                                subtitle: Text(item['message'] as String),
                                onTap: () async {
                                  await widget.api.request(
                                    'PATCH',
                                    '/notifications/${item['id']}/read',
                                  );
                                  refresh();
                                },
                              ),
                            ),
                          )
                          .toList(),
                    );
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

String incidentStatus(dynamic value) => switch (value) {
  'reported' => 'Reportado',
  'verifying' => 'En verificación',
  'assigned' => 'Asignado',
  'en_route' => 'Unidad en camino',
  'attending' => 'En atención',
  'resolved' => 'Resuelto',
  'closed' => 'Cerrado',
  _ => 'Estado pendiente de actualizar',
};

class ReportDetail extends StatefulWidget {
  const ReportDetail({super.key, required this.api, required this.id});
  final ApiClient api;
  final String id;
  @override
  State<ReportDetail> createState() => _ReportDetailState();
}

class _ReportDetailState extends State<ReportDetail> {
  late Future<dynamic> report;
  @override
  void initState() {
    super.initState();
    report = widget.api.request('GET', '/incidents/${widget.id}');
  }

  Future<void> refresh() async {
    setState(() {
      report = widget.api.request('GET', '/incidents/${widget.id}');
    });
    try {
      await report;
    } catch (_) {
      /* El builder muestra el error. */
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Seguimiento')),
    body: RefreshIndicator(
      onRefresh: refresh,
      child: FutureBuilder<dynamic>(
        future: report,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              children: const [Center(child: CircularProgressIndicator())],
            );
          }
          if (snapshot.hasError || !snapshot.hasData) {
            return ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              children: [
                ScreenPadding(
                  child: snapshot.hasError
                      ? MessageCard(message: snapshot.error.toString())
                      : const Center(child: CircularProgressIndicator()),
                ),
              ],
            );
          }
          final incident = Map<String, dynamic>.from(snapshot.data as Map);
          final history = (incident['history'] as List?) ?? [];
          return ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            children: [
              ScreenPadding(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      incident['reference'] as String,
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                    const SizedBox(height: 12),
                    MessageCard(
                      message:
                          'Estado actual: ${incidentStatus(incident['status'])}',
                    ),
                    Card(
                      child: ListTile(
                        title: const Text('Descripción'),
                        subtitle: Text(
                          incident['description']?.toString() ?? '—',
                        ),
                      ),
                    ),
                    Card(
                      child: ListTile(
                        title: const Text('Fecha de reporte'),
                        subtitle: Text(formatDate(incident['createdAt'])),
                      ),
                    ),
                    const Text('Mis fotografías · consulta durante 5 días'),
                    const Text(
                      'La institución conserva las evidencias después de este plazo.',
                    ),
                    for (final photo in (incident['evidence'] as List? ?? []))
                      if (DateTime.tryParse(
                            photo['uploadedAt']?.toString() ?? '',
                          )
                          case final DateTime uploaded)
                        if (DateTime.now().toUtc().isBefore(
                          uploaded.toUtc().add(const Duration(days: 5)),
                        ))
                          FutureBuilder<Uint8List>(
                            future: widget.api.evidencePhoto(
                              widget.id,
                              photo['id'] as String,
                            ),
                            builder: (context, image) => image.hasError
                                ? MessageCard(message: image.error.toString())
                                : image.hasData
                                ? Padding(
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 8,
                                    ),
                                    child: Image.memory(
                                      image.data!,
                                      height: 220,
                                      fit: BoxFit.contain,
                                    ),
                                  )
                                : const Center(
                                    child: CircularProgressIndicator(),
                                  ),
                          ),
                    Text(
                      'Línea de tiempo',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    if (history.isEmpty)
                      const MessageCard(
                        message: 'Aún no hay eventos disponibles.',
                      ),
                    ...history.map(
                      (event) => ListTile(
                        leading: const Icon(Icons.timeline),
                        title: Text(
                          event['eventType'] == 'created'
                              ? 'Reporte creado'
                              : '${incidentStatus(event['previousValue'])} → ${incidentStatus(event['newValue'])}',
                        ),
                        subtitle: Text(formatDate(event['createdAt'])),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    ),
  );
}
