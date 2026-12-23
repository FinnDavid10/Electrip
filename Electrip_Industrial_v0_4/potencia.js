// ===== Calculadora única: potencia, corriente y cos φ (mono, bi y trifásica) =====
const SISTEMAS_POTENCIA = {
  mono230:  { tension: 230, factorFases: 1 },
  bifasico: { tension: 400, factorFases: 1 },
  tri230:   { tension: 230, factorFases: Math.sqrt(3) },
  tri400:   { tension: 400, factorFases: Math.sqrt(3) }
};

function potenciaPorId(id) {
  return document.getElementById(id);
}

function potenciaFormatear(numero) {
  return (Math.round(numero * 1000) / 1000).toString().replace('.', ',');
}

// Acepta 0,72 o 72 (%): si el número es mayor que 1, se entiende que está en %
function potenciaAFraccion(numero) {
  return (numero > 1) ? numero / 100 : numero;
}


// Al cambiar de sistema, se rellena la tensión típica (aun así se puede editar)
function potenciaCambiarSistema() {
  const sistema = SISTEMAS_POTENCIA[potenciaPorId('potSistema').value];
  potenciaPorId('potTension').value = sistema.tension;
  potenciaCalcular();
}

// Se oculta el campo que se va a calcular
function potenciaCambiarOperacion() {
  const operacion = potenciaPorId('potOperacion').value;
  potenciaPorId('potCampoPotencia').style.display  = (operacion === 'potencia')  ? 'none' : '';
  potenciaPorId('potCampoCorriente').style.display = (operacion === 'corriente') ? 'none' : '';
  potenciaPorId('potCampoCos').style.display       = (operacion === 'cos')       ? 'none' : '';
  potenciaCalcular();
}

function potenciaCalcular() {
  const sistema     = SISTEMAS_POTENCIA[potenciaPorId('potSistema').value];
  const operacion   = potenciaPorId('potOperacion').value;
  const tension     = parseFloat(potenciaPorId('potTension').value);
  const potenciaKw  = parseFloat(potenciaPorId('potPotencia').value);
  const corriente   = parseFloat(potenciaPorId('potCorriente').value);
  const cosPhi      = potenciaAFraccion(parseFloat(potenciaPorId('potCos').value));
  const rpm         = parseFloat(potenciaPorId('potRpm').value);
  const textoRendimiento = potenciaPorId('potRendimiento').value;
  const rendimiento = (textoRendimiento === '') ? 1 : potenciaAFraccion(parseFloat(textoRendimiento));
  const salida      = potenciaPorId('potResultado');

  const mostrarError = mensaje => {
    salida.innerHTML = '<p class="error">' + mensaje + '</p>';
  };

  if (isNaN(tension) || tension <= 0) return mostrarError('La tensión debe ser mayor que 0.');
  if (isNaN(rendimiento) || rendimiento <= 0 || rendimiento > 1) {
    return mostrarError('El rendimiento η debe estar entre 0 y 1 (si no es un motor, déjalo vacío o en 1).');
  }

  // k × V: el "bloque" que se repite en todas las fórmulas
  const factorFases = sistema.factorFases;
  const kPorV = factorFases * tension;

  let potenciaUtilKw;   // potencia del eje (la de la placa del motor)
  let corrienteFinal;   // amperios
  let cosPhiFinal;      // factor de potencia
  let formula;
  let sustitucion;

  if (operacion === 'corriente') {
    if (isNaN(potenciaKw) || isNaN(cosPhi)) return mostrarError('Rellena la potencia y el cos φ.');
    if (cosPhi <= 0 || cosPhi > 1) return mostrarError('cos φ debe estar entre 0 (sin incluir) y 1.');
    potenciaUtilKw = potenciaKw;
    cosPhiFinal = cosPhi;
    corrienteFinal = (potenciaKw * 1000) / (kPorV * cosPhi * rendimiento);
    formula = 'I = P / (k × V × cos φ × η)';
    sustitucion = `I = ${potenciaFormatear(potenciaKw * 1000)} / (${potenciaFormatear(factorFases)} × ${potenciaFormatear(tension)} × ${potenciaFormatear(cosPhi)} × ${potenciaFormatear(rendimiento)})`;
  }

  if (operacion === 'potencia') {
    if (isNaN(corriente) || isNaN(cosPhi)) return mostrarError('Rellena la intensidad y el cos φ.');
    if (corriente < 0 || cosPhi < 0 || cosPhi > 1) return mostrarError('Revisa I (≥ 0) y cos φ (entre 0 y 1).');
    corrienteFinal = corriente;
    cosPhiFinal = cosPhi;
    potenciaUtilKw = (kPorV * corriente * cosPhi * rendimiento) / 1000;
    formula = 'P = k × V × I × cos φ × η';
    sustitucion = `P = ${potenciaFormatear(factorFases)} × ${potenciaFormatear(tension)} × ${potenciaFormatear(corriente)} × ${potenciaFormatear(cosPhi)} × ${potenciaFormatear(rendimiento)}`;
  }

  if (operacion === 'cos') {
    if (isNaN(potenciaKw) || isNaN(corriente)) return mostrarError('Rellena la potencia y la intensidad.');
    if (corriente <= 0) return mostrarError('La intensidad debe ser mayor que 0.');
    const cosCalculado = (potenciaKw * 1000) / (kPorV * corriente * rendimiento);
    if (cosCalculado > 1) return mostrarError('cos φ sale mayor que 1: revisa los datos (la potencia es demasiado alta para esa intensidad).');
    potenciaUtilKw = potenciaKw;
    corrienteFinal = corriente;
    cosPhiFinal = cosCalculado;
    formula = 'cos φ = P / (k × V × I × η)';
    sustitucion = `cos φ = ${potenciaFormatear(potenciaKw * 1000)} / (${potenciaFormatear(factorFases)} × ${potenciaFormatear(tension)} × ${potenciaFormatear(corriente)} × ${potenciaFormatear(rendimiento)})`;
  }

  // ----- Datos derivados -----
  const potenciaAbsorbidaKw = potenciaUtilKw / rendimiento;            // lo que pide a la red
  const potenciaAparenteKva = (kPorV * corrienteFinal) / 1000;         // S = k × V × I
  const potenciaReactivaKvar = Math.sqrt(Math.max(potenciaAparenteKva ** 2 - potenciaAbsorbidaKw ** 2, 0));
  const potenciaCv = potenciaUtilKw / 0.7355;                          // 1 CV = 735,5 W
  const anguloGrados = Math.acos(Math.min(cosPhiFinal, 1)) * 180 / Math.PI;

  let html = `
    <p><b>Fórmula:</b> ${formula}</p>
    <p>${sustitucion}</p>`;

  if (operacion === 'corriente') html += `<p><b>I = ${potenciaFormatear(corrienteFinal)} A</b></p>`;
  if (operacion === 'potencia')  html += `<p><b>P = ${potenciaFormatear(potenciaUtilKw)} kW</b> (${potenciaFormatear(potenciaUtilKw * 1000)} W · ${potenciaFormatear(potenciaCv)} CV)</p>`;
  if (operacion === 'cos')       html += `<p><b>cos φ = ${potenciaFormatear(cosPhiFinal)}</b> (φ = ${potenciaFormatear(anguloGrados)}°)</p>`;

  html += `
    <p>Potencia absorbida de la red: ${potenciaFormatear(potenciaAbsorbidaKw)} kW</p>
    <p>Potencia aparente S = k × V × I = ${potenciaFormatear(potenciaAparenteKva)} kVA</p>
    <p>Potencia reactiva Q = ${potenciaFormatear(potenciaReactivaKvar)} kVAr</p>`;

  if (rpm > 0) {
    const parNm = 9550 * potenciaUtilKw / rpm;
    html += `<p>Par = 9550 × P(kW) / rpm = ${potenciaFormatear(parNm)} N·m</p>`;
  }

  salida.innerHTML = html;
}

// Calcula automáticamente al escribir o cambiar cualquier campo
['potTension', 'potPotencia', 'potCorriente', 'potCos', 'potRendimiento', 'potRpm'].forEach(id => {
  potenciaPorId(id).addEventListener('input', potenciaCalcular);
});

// Estado inicial
potenciaCambiarOperacion();