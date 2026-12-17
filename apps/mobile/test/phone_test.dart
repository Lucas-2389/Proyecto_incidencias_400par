import 'package:flutter_test/flutter_test.dart';
import 'package:incidencias_mobile/core/phone.dart';

void main() {
  test('los números se marcan solo con dígitos', () {
    expect(PhoneCalls.digits('105'), '105');
    expect(PhoneCalls.digits('066-314002'), '066314002');
    expect(PhoneCalls.digits('066 319466'), '066319466');
    expect(PhoneCalls.digits('980-121-593'), '980121593');
    expect(PhoneCalls.digits('+51 990 544 730'), '+51990544730');
    expect(PhoneCalls.digits('sin número'), '');
  });
}
