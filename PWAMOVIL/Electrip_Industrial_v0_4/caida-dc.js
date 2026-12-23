// Calculadora de caída de tensión en corriente continua
// caida (V) = 2 · longitud · corriente / (conductividad · seccion)

const SECCIONES_COMERCIALES_MM2 = [0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120];

// Convierte un número a texto con coma decimal (ej. 0.208 -> "0,21")
function formatearNumero(numero, decimales) {
  return numero.toLocaleString('es-ES', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales
  });
}
// Escribe la sección sin ceros de sobra (2.5 -> "2,5", 4 -> "4", 0.75 -> "0,75")
function formatearSeccion(seccionMm2) {
  return seccionMm2.toLocaleString('es-ES', { maximumFractionDigits: 2 });
}

function calcularCaidaDC() {
  const tensionFuenteVoltios = parseFloat(document.getElementById('dcTension').value);
  const corrienteAmperios = parseFloat(document.getElementById('dcCorriente').value);
  const longitudMetros = parseFloat(document.getElementById('dcLongitud').value);
  const seccionMm2 = parseFloat(document.getElementById('dcSeccion').value);
  const conductividad = parseFloat(document.getElementById('dcMaterial').value);
  const limitePorcentaje = parseFloat(document.getElementById('dcLimite').value);

  const salidaCaidaVoltios = document.getElementById('dcCaidaVoltios');
  const salidaCaidaPorcentaje = document.getElementById('dcCaidaPorcentaje');
  const salidaTensionCarga = document.getElementById('dcTensionCarga');
  const salidaSeccionMinima = document.getElementById('dcSeccionMinima');
  const salidaAviso = document.getElementById('dcAviso');
  const salidaPasos = document.getElementById('dcPasos');

  // La sección ya NO es obligatoria
  const datosValidos = [tensionFuenteVoltios, corrienteAmperios, longitudMetros, conductividad]
    .every(valor => !isNaN(valor) && valor > 0);

  // ¿El usuario ha elegido una sección para comprobar?
  const hayseccionElegida = !isNaN(seccionMm2) && seccionMm2 > 0;

  if (!datosValidos) {
    salidaCaidaVoltios.textContent = '—';
    salidaCaidaPorcentaje.textContent = '—';
    salidaTensionCarga.textContent = '—';
    salidaSeccionMinima.textContent = '—';
    salidaAviso.textContent = 'Rellena tensión, corriente y longitud con valores mayores que 0.';
    salidaPasos.innerHTML = '';
    return;
  }

  // 1) Sección mínima para no pasar del límite (siempre se calcula)
  const caidaMaximaVoltios = tensionFuenteVoltios * limitePorcentaje / 100;
  const seccionMinimaCalculadaMm2 = (2 * longitudMetros * corrienteAmperios) / (conductividad * caidaMaximaVoltios);
  const seccionComercialMm2 = SECCIONES_COMERCIALES_MM2.find(s => s >= seccionMinimaCalculadaMm2);

  salidaSeccionMinima.textContent = seccionComercialMm2
    ? formatearSeccion(seccionComercialMm2) + ' mm²'
    : 'Más de 120 mm²';

  let pasosHtml =
    '<li>ΔU máxima = ' + tensionFuenteVoltios + ' · ' + limitePorcentaje + ' / 100 = ' + formatearNumero(caidaMaximaVoltios, 2) + ' V</li>' +
    '<li>S mínima = 2 · ' + longitudMetros + ' · ' + corrienteAmperios + ' / (' + conductividad + ' · ' + formatearNumero(caidaMaximaVoltios, 2) + ') = ' + formatearNumero(seccionMinimaCalculadaMm2, 2) + ' mm²</li>';

  // 2) Si no hay sección elegida, terminamos aquí
  if (!hayseccionElegida) {
    salidaCaidaVoltios.textContent = '—';
    salidaCaidaPorcentaje.textContent = '—';
    salidaTensionCarga.textContent = '—';
    salidaAviso.textContent = seccionComercialMm2
      ? 'Usa como mínimo ' + formatearSeccion(seccionComercialMm2) + ' mm² (comercial) para no pasar del ' + limitePorcentaje + ' %.'
      : 'Con esta corriente y longitud ningún cable de la lista cumple. Sube la tensión o acorta el cable.';
    salidaPasos.innerHTML = pasosHtml;
    return;
  }

  // 3) Si hay sección elegida, comprobamos ese cable
  const caidaVoltios = (2 * longitudMetros * corrienteAmperios) / (conductividad * seccionMm2);
  const caidaPorcentaje = (caidaVoltios / tensionFuenteVoltios) * 100;
  const tensionEnCargaVoltios = tensionFuenteVoltios - caidaVoltios;

  salidaCaidaVoltios.textContent = formatearNumero(caidaVoltios, 2) + ' V';
  salidaCaidaPorcentaje.textContent = formatearNumero(caidaPorcentaje, 1) + ' %';
  salidaTensionCarga.textContent = formatearNumero(tensionEnCargaVoltios, 2) + ' V';

  salidaAviso.textContent = caidaPorcentaje <= limitePorcentaje
    ? '✔ Cumple: ' + formatearNumero(caidaPorcentaje, 1) + ' % es menor que el límite de ' + limitePorcentaje + ' %.'
    : '✘ No cumple: ' + formatearNumero(caidaPorcentaje, 1) + ' % supera el límite de ' + limitePorcentaje + ' %. Sube la sección o reduce la longitud.';

  pasosHtml +=
    '<li>Con tu cable de ' + seccionMm2 + ' mm²: ΔU = 2 · ' + longitudMetros + ' · ' + corrienteAmperios + ' / (' + conductividad + ' · ' + seccionMm2 + ') = ' + formatearNumero(caidaVoltios, 3) + ' V</li>' +
    '<li>% = ' + formatearNumero(caidaVoltios, 3) + ' / ' + tensionFuenteVoltios + ' · 100 = ' + formatearNumero(caidaPorcentaje, 2) + ' %</li>' +
    '<li>Tensión en la carga = ' + tensionFuenteVoltios + ' − ' + formatearNumero(caidaVoltios, 3) + ' = ' + formatearNumero(tensionEnCargaVoltios, 2) + ' V</li>';

  salidaPasos.innerHTML = pasosHtml;
}
// Recalcular cada vez que se toca un campo
['dcTension', 'dcCorriente', 'dcLongitud', 'dcSeccion', 'dcMaterial', 'dcLimite'].forEach(id => {
  const campo = document.getElementById(id);
  if (campo) {
    campo.addEventListener('input', calcularCaidaDC);
    campo.addEventListener('change', calcularCaidaDC);
  }
});

// Calcular una vez al cargar la página
calcularCaidaDC();