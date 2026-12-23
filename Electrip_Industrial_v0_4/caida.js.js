(function () {
  const $ = id => document.getElementById(id);
  const GAMMA = { Cobre: { PVC: 48, XLPE: 44 }, Aluminio: { PVC: 30, XLPE: 28 } };
  const COMERCIALES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
  const MARGEN_RECOMENDADA = 0.90; // por encima de este % de la Iz se recomienda subir una sección

  const num = el => {
    const v = parseFloat(String(el.value).replace(',', '.'));
    return isFinite(v) ? v : NaN;
  };
  const fmt = (x, d = 2) => x.toLocaleString('es-ES', { maximumFractionDigits: d });
    // cos φ: solo se usa si el campo está visible (Local / Industria); si no, 1
  function leerCos() {
    const fila = $('fila-cos');
    const inp = $('section-cos');
    if (!fila || !inp || fila.style.display === 'none') return 1;
    const c = num(inp);
    return (c > 0 && c <= 1) ? c : 1;
  }

  function leerSeccionTabla() {
    const m = ($('section-result').textContent || '').replace(',', '.').match(/\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  }

  function mostrarPE(sFase) {
    const el = $('pe-result');
    if (!el) return;
    const pe = isFinite(sFase) ? seccionPE(sFase) : undefined;
    el.textContent = pe ? fmt(pe, 1) + ' mm²' : '—';
  }

  function mostrarRecomendada(sFinal) {
    const fila = $('rec-fila');
    const nota = $('rec-nota');
    if (!fila) return;

    // La recomendación se calcula sobre la sección final que muestra la app
    // (la mayor entre intensidad y caída de tensión), no sobre la sección
    // inicial de la tabla. Así también funciona cuando manda la caída.
    const sBase = isFinite(sFinal) ? sFinal : leerSeccionTabla();
    const material = $('section-material').value;
    const method = $('section-method').value;
    const insulation = $('section-insulation').value;
    const loaded = Number($('section-loaded').value);
    const row = typeof lookupAmpacity === 'function'
      ? lookupAmpacity(material, sBase, method, insulation, loaded)
      : null;
    const izTabulada = row && row.ampacity != null ? Number(row.ampacity) : NaN;
    const iz = izTabulada * (window.sectionKTotal || 1);
    const Ibase = num($('section-current'));
    const motor = $('section-motor') && $('section-motor').checked;
    const I = Ibase * (motor ? 1.25 : 1);

    let rec = null;
    const indice = COMERCIALES.indexOf(sBase);
    if (isFinite(sBase) && indice >= 0 && indice < COMERCIALES.length - 1 &&
        isFinite(iz) && iz > 0 && isFinite(I) && I > 0 && I / iz >= MARGEN_RECOMENDADA) {
      rec = COMERCIALES[indice + 1];
    }

    fila.style.display = rec ? '' : 'none';
    const filaPE = $('rec-pe-fila');
    if (filaPE) filaPE.style.display = rec ? '' : 'none';
    if (nota) nota.textContent = rec
      ? 'Recomendada: la sección final de ' + fmt(sBase, 1) + ' mm² trabajaría al ' + fmt((I / iz) * 100, 1) +
        ' % de su intensidad admisible corregida. Se propone subir una sección comercial para dejar más margen.'
      : '';
    if (rec) {
      $('rec-valor').textContent = fmt(rec, 1) + ' mm²';
      const pePE = $('rec-pe-valor');
      if (pePE) pePE.textContent = fmt(seccionPE(rec), 1) + ' mm²';
    } else {
      $('rec-valor').textContent = '—';
      const pePE = $('rec-pe-valor');
      if (pePE) pePE.textContent = '—';
    }
  }
  // Fila 0: paso por intensidad (siempre visible, no depende de la longitud)
  function pasoIntensidad() {
    const I = num($('section-current'));
    const motor = $('section-motor') && $('section-motor').checked;
    const kM = motor ? 1.25 : 1;
    const kT = window.sectionKTotal;
    const s = leerSeccionTabla();
    $('vd-f0').textContent = 'Por intensidad: I req. = Ib · ' + (motor ? '1,25 (motor) · ' : '') + '1 / k total → sección de tabla';
    $('vd-c0').textContent = (I > 0 && kT > 0)
      ? fmt(I) + ' · ' + fmt(kM) + ' / ' + fmt(kT, 3) + ' = ' + fmt(I * kM / kT) + ' A → ' + (isFinite(s) ? fmt(s, 1) + ' mm²' : 'fuera de tabla')
      : '—';
  }
  function reset(msg) {
    mostrarRecomendada(leerSeccionTabla());
    mostrarPE(leerSeccionTabla());
    $('vd-smin').textContent = '—';
    $('vd-sfinal').textContent = '—';
    $('vd-real').textContent = '—';
   const kTxtR = $('section-loaded').value === '3' ? '√3' : '2';
    $('vd-f1').textContent = 'ΔU máx = (% / 100) · U';
    $('vd-f2').textContent = 'S = ' + kTxtR + ' · L · I · cos φ / (γ · ΔU máx)';
    $('vd-f3').textContent = 'Sección comercial: la normalizada igual o superior a S';
    $('vd-f4').textContent = 'Sección final: la mayor entre intensidad y caída';
    $('vd-f5').textContent = 'ΔU real = ' + kTxtR + ' · L · I · cos φ / (γ · S)   y   % = ΔU / U · 100';
    for (let i = 1; i <= 5; i++) $('vd-c' + i).textContent = '—';
        $('vd-message').textContent = msg;
  }

   function calc() {
    pasoIntensidad();
    const L = num($('vd-length'));
    const I = num($('section-current'));
    const maxPct = num($('vd-max'));

    // Campo opcional: sin longitud no se calcula nada
    if (!(L > 0)) return reset('Introduce la longitud para calcular la caída de tensión. Es opcional.');
    if (!(I > 0)) return reset('Falta la intensidad de diseño.');
    if (!(maxPct > 0)) return reset('Indica la caída máxima admitida (%).');

    const tri = $('section-loaded').value === '3';
    const k = tri ? Math.sqrt(3) : 2;
    const kTxt = tri ? '√3' : '2';
    const U = tri ? 400 : 230;
    const g = GAMMA[$('section-material').value][$('section-insulation').value];
        const cos = leerCos();

    // Sección mínima por caída de tensión
    const dUmax = (maxPct / 100) * U;
        const sMin = (k * L * I * cos) / (g * dUmax);
    const sCom = COMERCIALES.find(s => s >= sMin);
      if (!sCom) {
      // Más de 300 mm²: no hay una sección comercial única. Se escribe la S mínima para que tipos.js calcule los cables en paralelo.
      reset('Sección por encima de 300 mm²: se calculan varios cables en paralelo.');
      $('vd-smin').textContent = fmt(sMin) + ' mm² → varios cables en paralelo';
      return;
    }

    // Sección por intensidad: se lee del resultado que ya calcula la app
    const m = ($('section-result').textContent || '').replace(',', '.').match(/\d+(\.\d+)?/);
    const sTabla = m ? parseFloat(m[0]) : NaN;
    const sFinal = isFinite(sTabla) ? Math.max(sTabla, sCom) : sCom;
    mostrarPE(sFinal);
    mostrarRecomendada(sFinal);

    // Caída real con la sección final
        const dU = (k * L * I * cos) / (g * sFinal);
    const pct = (dU / U) * 100;

    // Resultados
    $('vd-smin').textContent = fmt(sMin) + ' mm² → comercial ' + fmt(sCom, 1) + ' mm²';
    $('vd-sfinal').textContent = fmt(sFinal, 1) + ' mm²';
    $('vd-real').textContent = fmt(dU) + ' V (' + fmt(pct) + ' %)';

    // Paso a paso: fórmula (izquierda) y cálculo con números (derecha)
    $('vd-f1').textContent = 'ΔU máx = (% / 100) · U';
    $('vd-c1').textContent = '(' + fmt(maxPct, 1) + ' / 100) · ' + fmt(U, 0) + ' = ' + fmt(dUmax) + ' V';

    $('vd-f2').textContent = 'S = ' + kTxt + ' · L · I · cos φ / (γ · ΔU máx)';
    $('vd-c2').textContent = fmt(k, 3) + ' · ' + fmt(L) + ' · ' + fmt(I) + ' · ' + fmt(cos) + ' / (' + g + ' · ' + fmt(dUmax) + ') = ' + fmt(sMin) + ' mm²';

    $('vd-f3').textContent = 'Sección comercial: la normalizada igual o superior a S';
    $('vd-c3').textContent = fmt(sMin) + ' → ' + fmt(sCom, 1) + ' mm²';

    $('vd-f4').textContent = 'Sección final: la mayor entre intensidad y caída';
    $('vd-c4').textContent = isFinite(sTabla)
      ? 'máx(' + fmt(sTabla, 1) + ' ; ' + fmt(sCom, 1) + ') = ' + fmt(sFinal, 1) + ' mm²'
      : fmt(sFinal, 1) + ' mm² (solo caída)';

    $('vd-f5').textContent = 'ΔU real = ' + kTxt + ' · L · I · cos φ / (γ · S)   y   % = ΔU / U · 100';
    $('vd-c5').textContent = fmt(k, 3) + ' · ' + fmt(L) + ' · ' + fmt(I) + ' · ' + fmt(cos) + ' / (' + g + ' · ' + fmt(sFinal, 1) + ') = ' +
      fmt(dU) + ' V → ' + fmt(dU) + ' / ' + fmt(U, 0) + ' · 100 = ' + fmt(pct) + ' %';

    $('vd-message').textContent = (pct <= maxPct ? 'Cumple' : 'No cumple') +
      ' el límite del ' + fmt(maxPct, 1) + ' % con U = ' + fmt(U, 0) + ' V y γ = ' + g +
            '. Se usa cos φ = ' + fmt(cos) + ' y no se incluye reactancia (líneas largas con secciones grandes) ni caída en el arranque del motor.' +
      (isFinite(sTabla) ? '' : ' No se pudo leer la sección por intensidad; el resultado solo tiene en cuenta la caída.');
  }

  const ids = ['section-material', 'section-method', 'section-insulation', 'section-loaded',
               'section-current', 'section-temp', 'section-group', 'section-motor',
               'vd-length', 'vd-max', 'section-cos'];
  ids.forEach(id => {
    const el = $(id);
    if (!el) return;
    // setTimeout para que corra después de que app.js actualice la sección por intensidad
    el.addEventListener('input', () => setTimeout(calc, 0));
    el.addEventListener('change', () => setTimeout(calc, 0));
  });

  setTimeout(calc, 0);
})();

function seccionPE(sFase) {
  const normalizadas = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
  if (sFase <= 16) return sFase;
  if (sFase <= 35) return 16;
  const mitad = sFase / 2;
  return normalizadas.find(s => s >= mitad);
}
(function () {
  const $ = id => document.getElementById(id);
  const NORMALIZADOS = [6,10,16,20,25,32,40,50,63,80,100,125,160,200,250,315,400,630];
  // k del cable para cortocircuito (UNE-HD 60364-4-43)
  const K_CC = { Cobre: { PVC: 115, XLPE: 143 }, Aluminio: { PVC: 76, XLPE: 94 } };

  const num = el => {
    if (!el) return NaN;
    const v = parseFloat(String(el.value).replace(',', '.'));
    return isFinite(v) ? v : NaN;
  };
  const fmt = (x, d = 2) => x.toLocaleString('es-ES', { maximumFractionDigits: d });
  const leerMm2 = id => {
    const m = ($(id).textContent || '').replace(',', '.').match(/\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  };

  // Sección final: la de caída si hay longitud, si no la de intensidad
  function seccionFinal() {
    const s = leerMm2('vd-sfinal');
    return isFinite(s) ? s : leerMm2('section-result');
  }

  function izCorregida(sFin) {
    const row = typeof lookupAmpacity === 'function'
      ? lookupAmpacity($('section-material').value, sFin, $('section-method').value,
                       $('section-insulation').value, Number($('section-loaded').value))
      : null;
    if (!row || row.ampacity == null) return NaN;
    return row.ampacity * (window.sectionKTotal || 1);
  }

  function comprobar() {
    const sFin = seccionFinal();
    const Ib = num($('section-current'));
    const In = num($('pc-in'));
    const iz = isFinite(sFin) ? izCorregida(sFin) : NaN;

    // Protección contra sobrecarga: Ib <= In <= Iz
    $('pc-iz').textContent = isFinite(iz) ? fmt(iz, 1) + ' A' : '—';
    if (isFinite(iz) && Ib > 0) {
      const validos = NORMALIZADOS.filter(n => n >= Ib && n <= iz);
      $('pc-rango').textContent = validos.length ? validos.join(' · ') + ' A' : 'Ninguno: sube la sección';
    } else {
      $('pc-rango').textContent = '—';
    }

    let msg;
    if (!isFinite(iz)) msg = 'Calcula primero la sección (falta intensidad de diseño o dato en la tabla).';
    else if (!(In > 0)) msg = 'Introduce el calibre para comprobar Ib ≤ In ≤ Iz.';
    else if (In < Ib) msg = 'No cumple: In (' + fmt(In, 1) + ' A) es menor que Ib (' + fmt(Ib, 1) + ' A). El magnetotérmico acabará saltando con la carga normal.';
    else if (In > iz) msg = 'No cumple: In (' + fmt(In, 1) + ' A) es mayor que Iz (' + fmt(iz, 1) + ' A). El cable no queda protegido contra sobrecarga: sube la sección o baja el calibre.';
    else msg = 'Cumple: ' + fmt(Ib, 1) + ' A ≤ ' + fmt(In, 1) + ' A ≤ ' + fmt(iz, 1) + ' A.';
    $('pc-msg').textContent = msg;

    // Cortocircuito: S >= Icc · √t / k
    const Icc = num($('cab-icc'));
    const t = num($('cab-t'));
    const k = K_CC[$('section-material').value][$('section-insulation').value];
    $('cab-k').textContent = String(k);
    if (!(Icc > 0) || !(t > 0)) {
      $('cab-smin').textContent = '—';
      $('cab-msg').textContent = 'Introduce Icc y tiempo de disparo. S ≥ Icc · √t / k. Es conservador: si tienes la I²t limitada del fabricante, usa S ≥ √(I²t) / k.';
    } else {
      const sMin = (Icc * 1000 * Math.sqrt(t)) / k;
      $('cab-smin').textContent = fmt(sMin) + ' mm²';
      $('cab-msg').textContent = !isFinite(sFin)
        ? 'Calcula primero la sección del cable para compararla.'
        : (sFin >= sMin ? 'Cumple: ' : 'No cumple: ') + 'el cable de ' + fmt(sFin, 1) + ' mm² ' +
          (sFin >= sMin ? 'aguanta' : 'no aguanta') + ' ' + fmt(Icc, 1) + ' kA durante ' + fmt(t, 3) + ' s (mínimo ' + fmt(sMin) + ' mm²).';
    }
  }

  // Potencia (kW) -> intensidad, con el cos φ del panel de caída
  function desdePotencia() {
    const P = num($('section-power'));
    const cos = num($('vd-cos')) || 1;
    if (!(P > 0) || !(cos > 0 && cos <= 1)) return;
    const tri = $('section-loaded').value === '3';
    const I = (P * 1000) / ((tri ? Math.sqrt(3) * 400 : 230) * cos);
    const inp = $('section-current');
    inp.value = I.toFixed(2);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const ids = ['section-material', 'section-method', 'section-insulation', 'section-loaded',
               'section-current', 'section-temp', 'section-group', 'section-motor',
               'vd-length', 'vd-max', 'vd-cos', 'pc-in', 'cab-icc', 'cab-t'];
  ids.forEach(id => {
    const el = $(id);
    if (!el) return;
    // 30 ms para correr después de app.js y caida.js.js
    el.addEventListener('input', () => setTimeout(comprobar, 30));
    el.addEventListener('change', () => setTimeout(comprobar, 30));
  });

  const pw = $('section-power');
  if (pw) pw.addEventListener('input', desdePotencia);
  ['vd-cos', 'section-loaded'].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('change', () => { if (num($('section-power')) > 0) desdePotencia(); });
  });

  setTimeout(comprobar, 30);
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

  const datosValidos = [tensionFuenteVoltios, corrienteAmperios, longitudMetros, seccionMm2, conductividad]
    .every(valor => !isNaN(valor) && valor > 0);

  if (!datosValidos) {
    salidaCaidaVoltios.textContent = '—';
    salidaCaidaPorcentaje.textContent = '—';
    salidaTensionCarga.textContent = '—';
    salidaSeccionMinima.textContent = '—';
    salidaAviso.textContent = 'Rellena tensión, corriente y longitud con valores mayores que 0.';
    salidaPasos.innerHTML = '';
    return;
  }

  // 1) Caída con la sección elegida
  const caidaVoltios = (2 * longitudMetros * corrienteAmperios) / (conductividad * seccionMm2);
  const caidaPorcentaje = (caidaVoltios / tensionFuenteVoltios) * 100;
  const tensionEnCargaVoltios = tensionFuenteVoltios - caidaVoltios;

  // 2) Sección mínima para no pasar del límite
  const caidaMaximaVoltios = tensionFuenteVoltios * limitePorcentaje / 100;
  const seccionMinimaCalculadaMm2 = (2 * longitudMetros * corrienteAmperios) / (conductividad * caidaMaximaVoltios);
  const seccionComercialMm2 = SECCIONES_COMERCIALES_MM2.find(s => s >= seccionMinimaCalculadaMm2);

  salidaCaidaVoltios.textContent = formatearNumero(caidaVoltios, 2) + ' V';
  salidaCaidaPorcentaje.textContent = formatearNumero(caidaPorcentaje, 1) + ' %';
  salidaTensionCarga.textContent = formatearNumero(tensionEnCargaVoltios, 2) + ' V';
  salidaSeccionMinima.textContent = seccionComercialMm2
    ? formatearNumero(seccionComercialMm2, 2).replace(',00', '') + ' mm²'
    : 'Más de 120 mm²';

  salidaAviso.textContent = caidaPorcentaje <= limitePorcentaje
    ? '✔ Cumple: ' + formatearNumero(caidaPorcentaje, 1) + ' % es menor que el límite de ' + limitePorcentaje + ' %.'
    : '✘ No cumple: ' + formatearNumero(caidaPorcentaje, 1) + ' % supera el límite de ' + limitePorcentaje + ' %. Sube la sección o reduce la longitud.';

  // 3) Paso a paso
  salidaPasos.innerHTML =
    '<li>ΔU = 2 · ' + longitudMetros + ' · ' + corrienteAmperios + ' / (' + conductividad + ' · ' + seccionMm2 + ') = ' + formatearNumero(caidaVoltios, 3) + ' V</li>' +
    '<li>% = ' + formatearNumero(caidaVoltios, 3) + ' / ' + tensionFuenteVoltios + ' · 100 = ' + formatearNumero(caidaPorcentaje, 2) + ' %</li>' +
    '<li>Tensión en la carga = ' + tensionFuenteVoltios + ' − ' + formatearNumero(caidaVoltios, 3) + ' = ' + formatearNumero(tensionEnCargaVoltios, 2) + ' V</li>' +
    '<li>ΔU máxima = ' + tensionFuenteVoltios + ' · ' + limitePorcentaje + ' / 100 = ' + formatearNumero(caidaMaximaVoltios, 2) + ' V</li>' +
    '<li>S mínima = 2 · ' + longitudMetros + ' · ' + corrienteAmperios + ' / (' + conductividad + ' · ' + formatearNumero(caidaMaximaVoltios, 2) + ') = ' + formatearNumero(seccionMinimaCalculadaMm2, 2) + ' mm²</li>';
}

// Recalcular cada vez que se toca un campo
['dcTension', 'dcCorriente', 'dcLongitud', 'dcSeccion', 'dcMaterial', 'dcLimite'].forEach(id => {
  const campo = document.getElementById(id);
  if (campo) {
    campo.addEventListener('input', calcularCaidaDC);
    campo.addEventListener('change', calcularCaidaDC);
  }
});

calcularCaidaDC();
})();