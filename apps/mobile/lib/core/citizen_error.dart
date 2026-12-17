import 'dart:async';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'api.dart';

String citizenError(Object? error) {
  if (error is SocketException || error is http.ClientException) {
    return 'No pudimos conectarnos. Revisa tu conexión a internet e inténtalo de nuevo.';
  }
  if (error is TimeoutException) {
    return 'La respuesta está tardando demasiado. Inténtalo de nuevo en unos momentos.';
  }
  if (error is ApiException &&
      error.status >= 400 &&
      error.status < 500 &&
      error.message.trim().isNotEmpty) {
    return '${error.message.trim()} Revisa los datos e inténtalo de nuevo.';
  }
  return 'No pudimos completar la acción. Inténtalo de nuevo en unos momentos.';
}
