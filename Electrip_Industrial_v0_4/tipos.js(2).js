function termicoRecomendado(ib, iz) {
  const calibres = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400];
  const n = calibres.find(c => c >= ib); // el primero que aguanta el consumo
  if (n === undefined) return "Fuera de tabla";
  if (n > iz) return "Sube de sección (" + n + " A no protege el cable)";
  return n + " A";
}
(function () {
  const $ = id => document.getElementById(id);

  const SISTEMAS = {
    mono:   { loaded: '2', U: 230, k: 2,            kTxt: '2'  },
    tri400: { loaded: '3', U: 400, k: Math.sqrt(3), kTxt: '√3' },
    tri230: { loaded: '3', U: 230, k: Math.sqrt(3), kTxt: '√3' }
  };
  window.sistemaActual = () => {
    const el = $('section-sistema');
    return el ? SISTEMAS[el.value] || null : null;
  };
  const selSis = $('section-sistema');
  if (selSis) selSis.addEventListener('change', () => {
    set('section-loaded', SISTEMAS[selSis.value].loaded, 'change');
  });

  const TIPOS = {
    vivienda: {
      maxCaida: 3, motor: false, sistema: 'mono', verMotor: false,
      txt: '<b>Vivienda:</b> caída máx. 3 % en la instalación interior (ITC-BT-19). ' +
           'Derivación individual: 1 % con contadores centralizados, 1,5 % con contador en la vivienda (ITC-BT-15).'
    },
       industria: {
      maxCaida: 5, motor: false, sistema: 'tri400', verMotor: false, verUso: true, verPot: true,
      txt: '<b>Local / Industria:</b> 3 % para alumbrado y 5 % para fuerza (ITC-BT-19). ' +
           'Se carga el 5 %; pon 3 si es un circuito de alumbrado.'
    },
    motor: {
      maxCaida: 5, motor: true, sistema: 'tri400', verMotor: true, verPot: true,
      txt: '<b>Motores:</b> ×1,25 sobre la intensidad nominal si alimenta un solo motor (ITC-BT-47). ' +
           'Caída máx. 5 % en régimen y hasta 15 % en el arranque.'
    },
      lga: {
      maxCaida: 0.5, motor: false, sistema: 'tri400', verMotor: false, verPot: true, cosDef: 0.9,
      txt: '<b>Acometida y LGA:</b> caída máx. 0,5 % con contadores totalmente centralizados y 1 % con centralizaciones parciales (ITC-BT-14); si es el caso, cambia el valor de la caída máxima. ' +
           'Sección mínima de la LGA: 10 mm² Cu o 16 mm² Al. La acometida (ITC-BT-11) la define la compañía distribuidora.'
    }
  };

  // cos φ típico según el tipo de circuito (el valor es la caída máx. del selector)
  const COS_USO = {
    '5':   0.85, // fuerza
    '3':   0.90, // alumbrado
    '6.5': 0.85, // fuerza con transformador propio
    '4.5': 0.90  // alumbrado con transformador propio
  };

  const selUso = $('section-uso');
  if (selUso) selUso.addEventListener('change', () => {
    set('vd-max', selUso.value, 'input');
    set('section-cos', COS_USO[selUso.value], 'input');
  });
  const selLga = $('section-lga');
if (selLga) selLga.addEventListener('change', () => set('vd-max', selLga.value, 'input'));

  const panel = $('calc-secciones');
  const parking = $('calc-parking');
  const detalles = document.querySelectorAll('details[data-tipo]');
  if (!panel || !parking || !detalles.length) return;

  function set(id, valor, evento) {
    const el = $(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = valor; else el.value = valor;
    el.dispatchEvent(new Event(evento, { bubbles: true }));
  }

  detalles.forEach(d => {
    const slot = d.querySelector('.calc-slot');
    d.addEventListener('toggle', () => {
        if (!['vivienda', 'industria', 'motor', 'lga'].includes(d.dataset.tipo)) return;
      if (d.open) {
        detalles.forEach(o => { if (o !== d) o.open = false; });
        const t = TIPOS[d.dataset.tipo];
        d.querySelector('.tipo-hint').innerHTML = t.txt;
        slot.appendChild(panel);
        if (t.maxCaida != null) set('vd-max', t.maxCaida, 'input');
        if (t.motor != null)    set('section-motor', t.motor, 'change');
        if (t.sistema != null)  set('section-sistema', t.sistema, 'change');
        const fm = $('fila-motor');
        if (fm) fm.style.display = t.verMotor ? '' : 'none';
        const fu = $('fila-uso');
        if (fu) fu.style.display = t.verUso ? '' : 'none';
        const fl = $('fila-lga');
if (fl) fl.style.display = d.dataset.tipo === 'lga' ? '' : 'none';
if (d.dataset.tipo === 'lga' && selLga) set('vd-max', selLga.value, 'input');
        if (t.verUso && selUso) selUso.value = String(t.maxCaida);
        const fc = $('fila-cos');
        if (fc) fc.style.display = t.verPot ? '' : 'none';
        const fi = $('fila-i-calc');
        if (fi) fi.style.display = t.verPot ? '' : 'none';
        const fe = $('fila-eta');
        if (fe) fe.style.display = t.verMotor ? '' : 'none';
        const fa = $('fila-arranque');
        if (fa) fa.style.display = t.verMotor ? '' : 'none';
                if (t.verMotor) {
          ['section-cos', 'section-eta'].forEach(id => { const e = $(id); if (e) delete e.dataset.manual; });
          set('section-cos', 0.85, 'input');
          set('section-eta', 0.85, 'input');
        }
        if (t.verUso && selUso) {
          selUso.value = String(t.maxCaida);
          set('section-cos', COS_USO[selUso.value], 'input');
          if (t.cosDef != null) set('section-cos', t.cosDef, 'input');
        }
      } else if (panel.parentElement === slot) {
        parking.appendChild(panel);
      }
    });
  });
    // Intensidad = P / (k · U · cos φ); k = √3 en trifásico, 1 en monofásico
  // Intensidad = P / (k · U · cos φ · η); k = √3 en trifásico, 1 en monofásico (η solo en motores)
  function calcularI() {
    const d = panel.closest('details[data-tipo]');
    const tipo = d ? d.dataset.tipo : '';
        if (tipo !== 'industria' && tipo !== 'motor' && tipo !== 'lga') return;
    const s = window.sistemaActual();
    const P = parseFloat($('section-power').value);
    const cos = parseFloat($('section-cos').value);
    const eta = tipo === 'motor' ? parseFloat($('section-eta').value) : 1;
    const out = $('section-i-calc');
    if (!s || !(P > 0) || !(cos > 0) || !(eta > 0)) { if (out) out.textContent = '—'; return; }
    const kI = s.loaded === '3' ? Math.sqrt(3) : 1;
    const I = (P * 1000) / (kI * s.U * cos * eta);
    if (out) out.textContent = I.toFixed(2).replace('.', ',') + ' A';
    set('section-current', I.toFixed(2), 'input');
  }
  ['section-power', 'section-cos', 'section-eta'].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('input', calcularI);
  });
    if (selSis) selSis.addEventListener('change', calcularI);
      
  // Valores típicos de cos φ y η según la potencia (motor 4 polos, orientativos).
  // Cada fila: [hasta kW, cos φ, η]
  const MOTOR_DEFECTO = [
    [0.37, 0.70, 0.70],
    [0.75, 0.77, 0.80],
    [1.1,  0.80, 0.83],
    [2.2,  0.82, 0.86],
    [4,    0.83, 0.88],
    [7.5,  0.85, 0.90],
    [15,   0.86, 0.92],
    [30,   0.88, 0.93],
    [55,   0.89, 0.94],
    [Infinity, 0.90, 0.95]
  ];
  // Si el usuario cambia cos φ o η a mano, dejamos de pisarlos
  ['section-cos', 'section-eta'].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('input', e => { if (e.isTrusted) el.dataset.manual = '1'; });
  });
  const inPower = $('section-power');
  if (inPower) inPower.addEventListener('input', () => {
    const d = panel.closest('details[data-tipo]');
    if (!d || d.dataset.tipo !== 'motor') return;
    const P = parseFloat(inPower.value);
    if (!(P > 0)) return;
    const f = MOTOR_DEFECTO.find(r => P <= r[0]);
    const cosEl = $('section-cos'), etaEl = $('section-eta');
    if (cosEl && !cosEl.dataset.manual) set('section-cos', f[1], 'input');
    if (etaEl && !etaEl.dataset.manual) set('section-eta', f[2], 'input');
  });

    // Intensidad admisible corregida = Iz tabulada × factor total (temperatura y agrupación)
   function numDe(id, etiqueta) {
    const el = $(id);
    if (!el) return NaN;
    const txt = el.textContent.replace(/\u00a0/g, ' ');
    let m;
    if (etiqueta) {
      // el primer número que aparece después de la etiqueta (ej. "Factor total")
      m = txt.match(new RegExp(etiqueta + '[^\\d]*(\\d+(?:[.,]\\d+)?)', 'i'));
      if (m) return parseFloat(m[1].replace(',', '.'));
    }
    m = txt.match(/\d+(?:[.,]\d+)?/);
    return m ? parseFloat(m[0].replace(',', '.')) : NaN;
  }
  function actualizarIzCorr() {
    let f = numDe('section-corr', 'Factor total');
    const iz = numDe('section-ampacity');
    if (!(f > 0 && f <= 1.3)) f = NaN;   // un factor fuera de rango es una lectura mala
    const outF = $('section-factor');
    const outI = $('section-iz-corr');
    if (outF) outF.textContent = isNaN(f) ? '—' : f.toFixed(2).replace('.', ',');
    if (outI) outI.textContent = (isNaN(f) || isNaN(iz))
      ? '—'
      : (iz * f).toFixed(1).replace('.', ',') + ' A';
  }
  ['section-corr', 'section-ampacity'].forEach(id => {
    const el = $(id);
    if (el) new MutationObserver(actualizarIzCorr)
      .observe(el, { childList: true, characterData: true, subtree: true });
  });
  actualizarIzCorr();
  
  // ===== Cálculo de secciones: Local/Industria y Motores =====
  function esIndustria() {
    const d = panel.closest('details[data-tipo]');
    return !!d && d.dataset.tipo === 'industria';
  }
  function esMotor() {
    const d = panel.closest('details[data-tipo]');
    return !!d && d.dataset.tipo === 'motor';
  }
    function esVivienda() {
    const d = panel.closest('details[data-tipo]');
    return !!d && d.dataset.tipo === 'vivienda';
      }
    function esLga() {
    const d = panel.closest('details[data-tipo]');
    return !!d && d.dataset.tipo === 'lga';
  }
  const nf = (n, d = 1) => Number.isFinite(n)
    ? n.toLocaleString('es-ES', { maximumFractionDigits: d }) : '—';
  function numTxt(id) {
    const el = $(id);
    if (!el) return NaN;
    const m = el.textContent.replace(/\u00a0/g, ' ').match(/\d+(?:[.,]\d+)?/);
    return m ? parseFloat(m[0].replace(',', '.')) : NaN;
  }
  const GAMMA = { Cobre: { PVC: 48, XLPE: 44 }, Aluminio: { PVC: 30, XLPE: 28 } };

  function pintarIndustria() {
    const top = $('ind-tabla-pura'), det = $('ind-detalle'), resTop = $('res-top'), resBottom = $('res-bottom');
    if (!top || !det) return;
    const ind = esIndustria(), mot = esMotor(), viv = esVivienda(), lga = esLga(), on = ind || mot || viv || lga;
    top.style.display = det.style.display = on ? '' : 'none';
    if (resTop) resTop.style.display = on ? 'none' : '';
    if (resBottom) resBottom.style.display = on ? 'none' : '';
    if (!on) return;

    try {
      const material = $('section-material').value;
      const method   = $('section-method').value;
      const ins      = $('section-insulation').value;
      const loaded   = Number($('section-loaded').value);
      const Ib       = Number($('section-current').value);   // en Motores es la In
      const cos      = $('section-cos') ? $('section-cos').value : '';
      const kM       = mot && $('section-motor') && $('section-motor').checked ? 1.25 : 1;
      const rows = sectionsData
        .filter(x => x.material === material && x.method === method &&
                     x.insulation === ins && x.loaded === loaded && x.ampacity != null)
        .sort((a, b) => a.section - b.section);
      const buscar = req => rows.find(r => r.ampacity >= req) || null;

      // ---- ARRIBA: a raja tabla ----
      const base = (Ib > 0) ? buscar(Ib) : null;
      top.innerHTML = `<div class="results">
      </div>`;

      // ---- ABAJO ----
      if (!(Ib > 0) || !rows.length) {
        det.innerHTML = '<p class="hint">Introduce la intensidad (o la potencia) para ver el cálculo.</p>';
        return;
      }
      const F = getCorrectionFactors();
      const kT = F.kTemp, kG = F.kGroup, kTot = F.kTotal;
      const esD = method === 'D1' || method === 'D2';
      const kOtros = kTot / (kT * kG);   // resistividad × profundidad (solo D; en el resto vale 1)
      if (!(kTot > 0)) {
        det.innerHTML = '<p class="hint">No se pueden calcular los factores de corrección.</p>';
        return;
      }

      const Iprot  = Ib * kM;
      const Iequiv = Iprot / kTot;
            const Imarg  = (mot ? Iprot : Iprot / 0.90) / kTot;   // el cable no pasa del 90 % de su capacidad
      const sMot   = buscar(Iprot);
      const sTemp  = buscar(Iprot / kT);
      const sCorr  = buscar(Iequiv);
      const sRec   = buscar(Imarg);
      // ---- CABLES EN PARALELO ----
      const filaMasGrande = rows[rows.length - 1];   // el cable más grande de la tabla (240)
      const vdmin = numTxt('vd-smin');

      // 1) Cables que hacen falta por intensidad (margen del 90 %)
      const cablesPorIntensidad = sRec ? 1 : Math.ceil(Imarg / filaMasGrande.ampacity);
      // 2) Cables que hacen falta por caída de tensión
      const cablesPorCaida = (Number.isFinite(vdmin) && vdmin > filaMasGrande.section)
        ? Math.ceil(vdmin / filaMasGrande.section) : 1;
      // 3) El automático es el mayor de los dos
      const cablesAuto = Math.max(cablesPorIntensidad, cablesPorCaida);

      // 4) El desplegable solo se ve si hace falta paralelo
      const desplegableCables = $('section-cables');
      const filaDesplegable = $('fila-cables');
      if (filaDesplegable) filaDesplegable.style.display = cablesAuto > 1 ? '' : 'none';
      const cablesElegidos = desplegableCables ? parseInt(desplegableCables.value, 10) : NaN;  // "auto" da NaN
      const cablesPorFase = (cablesAuto > 1 && Number.isFinite(cablesElegidos)) ? cablesElegidos : cablesAuto;
      const sVD = Number.isFinite(vdmin) ? (rows.find(r => r.section >= vdmin) || null) : null;
      const esDI = $('section-lga')?.selectedOptions[0]?.dataset.tramo === 'DI';
const minLGA = lga ? (esDI ? 6 : (material === 'Cobre' ? 10 : 16)) : 0;
const sMinLGA = minLGA ? (rows.find(r => r.section >= minLGA) || null) : null;

      // arranque del motor
      const L = parseFloat($('vd-length').value);
      const tri = loaded === 3;
      const kV = tri ? Math.sqrt(3) : 2;
      const sis = window.sistemaActual();
      const U = sis ? sis.U : (tri ? 400 : 230);
      const g = GAMMA[material] && GAMMA[material][ins];
      let ia = NaN, Ia = NaN, cosA = NaN, maxA = NaN, sArr = null;
      if (mot) {
        ia = parseFloat($('mot-ia').value);
        cosA = parseFloat($('mot-cos-arr').value);
        maxA = parseFloat($('mot-vd-arr').value);
        Ia = ia * Ib;
        if (L > 0 && Ia > 0 && cosA > 0 && maxA > 0 && g) {
          const sMinA = (kV * L * Ia * cosA) / (g * (maxA / 100) * U);
          sArr = rows.find(r => r.section >= sMinA) || null;
        }
      }

           let total = (cablesPorFase === 1 && sRec) ? sRec : filaMasGrande;   // con paralelo, partimos del 240
            [sVD, sArr, sMinLGA].forEach(c => { if (c && (!total || c.section > total.section)) total = c; });
// Si la protección no cabe en el cable, subimos de sección
const calibresProt = lga
  ? [16, 20, 25, 32, 35, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400]      // fusibles gG
  : [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400];  // térmicos
const factorProt = lga ? 1.45 / 1.6 : 1;
const inTermico = calibresProt.find(c => c >= Ib);
const sTer = inTermico ? rows.find(r => r.ampacity * kTot * cablesPorFase * factorProt >= inTermico) : null;
let antesDelTermico = null;
if (sTer && total && sTer.section > total.section) {
  antesDelTermico = total;
  total = sTer;
}

      const pctArr = (mot && total && L > 0 && Ia > 0 && g)
        ? (kV * L * Ia * cosA) / (g * total.section * cablesPorFase) / U * 100 : NaN;

      const COMERCIALES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
      let pe = null;
      if (total) {
        const s = total.section;
        pe = s <= 16 ? s : (s <= 35 ? 16 : (COMERCIALES.find(c => c >= s / 2) || s / 2));
      }
// ---- Textos para mostrar ----
const textoSeccionFase = cablesPorFase > 1
  ? `${cablesPorFase} × ${nf(total.section)} mm²`
  : `${nf(total.section)} mm²`;

// PE: mínimo la mitad del cobre total de una fase
const cablesPE = Math.ceil((cablesPorFase * total.section / 2) / total.section);
const textoPE = cablesPorFase > 1
  ? `${cablesPE} × ${nf(total.section)} mm²`
  : (pe ? nf(pe) + ' mm²' : '—');

let avisoParalelo = '';
if (cablesPorFase > 1) {
  avisoParalelo += `<p class="hint">⚠️ ${cablesPorFase} cables por fase en paralelo: misma longitud, sección y recorrido. Con tantos cables sube el agrupamiento, revisa el factor. ${(cablesPorFase > 6 || Ib > 800) ? 'Valorar blindobarra o pletina.' : ''}</p>`;
}
if (cablesPorCaida > cablesPorIntensidad) {
  avisoParalelo += `<p class="hint">Aquí manda la caída de tensión: por intensidad bastaban ${cablesPorIntensidad} cables, pero por la longitud hacen falta ${cablesPorCaida}.</p>`;
}
if (cablesPorFase < cablesAuto) {
  avisoParalelo += `<p class="hint">⛔ Con ${cablesPorFase} cables no se cumple el margen del 90 % ni la caída de tensión. Como mínimo hacen falta ${cablesAuto}.</p>`;
}
// Caída real en régimen con todos los cables en paralelo
const cosRegimen = (cos && !viv && parseFloat(cos) > 0 && parseFloat(cos) <= 1) ? parseFloat(cos) : 1;
const maxCaidaPct = parseFloat($('vd-max').value);
const pctRegimen = (cablesPorFase > 1 && L > 0 && Ib > 0 && g)
  ? (kV * L * Ib * cosRegimen) / (g * total.section * cablesPorFase) / U * 100 : NaN;
const filaCaidaRegimen = Number.isFinite(pctRegimen) ? `
          <div><span>Caída real en régimen con ${textoSeccionFase}</span><strong>${nf(pctRegimen, 2)} %${maxCaidaPct > 0 ? (pctRegimen <= maxCaidaPct ? ' ✅ cumple' : ' ⛔ no cumple') : ''}</strong></div>` : '';
      const cadena = [
        ['Tabla', base], ['Motor ×1,25', sMot], ['Temperatura', sTemp],
        [esD ? 'Agrupados + resistividad + profundidad' : 'Circuitos agrupados', sCorr], ['Margen 10 %', sRec]
      ];
      const motivos = [];
      for (let i = 1; i < cadena.length; i++) {
        const a = cadena[i - 1][1], b = cadena[i][1];
        if (a && b && b.section > a.section)
                  {
          let texto = `${cadena[i][0]}: ${nf(a.section)} → ${nf(b.section)} mm²`;
          if (cadena[i][0] === 'Margen 10 %')
            texto += ` (el de ${nf(a.section)} mm² iría al ${nf(Iequiv / a.ampacity * 100, 0)} % de su capacidad, máximo 90 %)`;
          motivos.push(texto);
        }
      }
         if (sVD && sRec && sVD.section > sRec.section) {
        let texto = `Metros (caída de tensión con ${nf(L)} m): ${nf(sRec.section)} → ${nf(sVD.section)} mm²`;
        const anterior = rows[rows.indexOf(sVD) - 1];   // la sección justo por debajo
        if (anterior && g && maxCaidaPct > 0) {
          const Lmax = (g * anterior.section * (maxCaidaPct / 100) * U) / (kV * Ib * cosRegimen);
          texto += ` (${nf(anterior.section)} mm² solo llega hasta ${nf(Lmax, 0)} m con un ${nf(maxCaidaPct, 2)} %)`;
        }
        motivos.push(texto);
      }
         if (sMinLGA && sRec) {
        const previaL = Math.max(sRec.section, sVD ? sVD.section : 0);
        if (sMinLGA.section > previaL)
         motivos.push(`Sección mínima ${esDI ? 'DI (ITC-BT-15)' : 'LGA (ITC-BT-14)'}: ${nf(previaL)} → ${nf(sMinLGA.section)} mm²`);
      }
if (antesDelTermico) {
  motivos.push(`${lga ? 'Fusible' : 'Térmico'} de ${inTermico} A:: ${nf(antesDelTermico.section)} → ${nf(total.section)} mm²`);
}
      const filasMotor = mot ? `
          <div><span>Motor (ITC-BT-47)</span><strong>×${nf(kM, 2)} → ${nf(Iprot, 2)} A</strong></div>` : '';
      const filasArranque = mot ? `
          <div><span>Intensidad de arranque Ia (${nf(ia, 1)} × In)</span><strong>${nf(Ia, 1)} A</strong></div>
          <div><span>Por caída en el arranque (máx. ${nf(maxA, 1)} %, cos φ ${nf(cosA, 2)})</span><strong>${sArr ? nf(sArr.section) + ' mm²' : (L > 0 ? 'fuera de tabla' : 'introduce la longitud')}</strong></div>` : '';
      const filaCaidaArr = (mot && Number.isFinite(pctArr)) ? `
          <div><span>Caída real en el arranque con la sección total</span><strong>${nf(pctArr, 2)} %</strong></div>` : '';
      const filaRecom = mot ? '' : `
          <div><span>Recomendación 10% </span><strong>${sRec ? nf(sRec.section) + ' mm² <b style="color:' + (Iequiv / sRec.ampacity > 0.9 ? '#b35c00' : '#1e7e34') + '">(al ' + nf(Iequiv / sRec.ampacity * 100, 0) + ' %)</b>' : '—'}</strong></div>`;
      // Iz = lo que aguanta el cable elegido, ya con correcciones
      const izCable = total.ampacity * kTot * cablesPorFase;
      const termico = !inTermico ? 'Fuera de tabla'
  : inTermico > izCable * factorProt ? 'Sube de sección'
  : inTermico + ' A' + (lga ? ' gG' : '');
      det.innerHTML = `
        <h3 class="subhead">Cálculo con correcciones</h3>
        <div class="results">
          <div><span>${mot ? 'Intensidad nominal In' : 'Intensidad de diseño Ib'}${cos && !viv ? ' (cos φ ' + cos + ')' : ''}</span><strong>${nf(Ib, 2)} A</strong></div>${filasMotor}
          <div><span>Columna aplicada</span><strong>${method} · ${ins} · ${loaded} conductores</strong></div>
          <div><span>Sin correcciones</span><strong>${base ? nf(base.section) + ' mm² (admite ' + nf(base.ampacity) + ' A)' : '—'}</strong></div>
          <div><span>${esD ? 'Factor terreno × resistividad × profundidad × agrupados' : 'Factor temperatura × agrupados'}</span><strong>${nf(kTot, 2)} (${nf(kT, 2)} × ${nf(kG, 2)}${esD ? ' × ' + nf(kOtros, 2) : ''})</strong></div>
          <div><span>Intensidad a cubrir en tabla</span><strong>${sCorr ? nf(sCorr.section) + ' mm² <b style="color:' + (Ib / kTot / sCorr.ampacity > 0.9 ? '#b35c00' : '#1e7e34') + '">(al ' + nf(Ib / kTot / sCorr.ampacity * 100, 0) + ' %)</b>' : '—'}</strong></div>${filaRecom}
          <div><span>Por caída de tensión en régimen${L > 0 ? ' (' + nf(L) + ' m)' : ''}</span><strong>${sVD ? nf(sVD.section) + ' mm²' : (Number.isFinite(vdmin) ? cablesPorCaida + ' × ' + nf(filaMasGrande.section) + ' mm²' : 'introduce la longitud')}</strong></div>${filasArranque}
                    <div><span>Sección total (${tri ? 'cada fase R, S, T' : 'cada conductor activo'})</span><strong>${textoSeccionFase} (admite ${nf(izCable)} A)</strong></div>
<div><span>Neutro (igual que la fase)</span><strong>${textoSeccionFase}</strong></div>
                  <div><span>PE</span><strong>${textoPE}</strong></div>${filaCaidaArr}${filaCaidaRegimen}
                  <div><span>${lga ? 'Fusible recomendado' : 'Térmico recomendado'}</span><strong>${termico}</strong></div>
        </div>
                <div style="margin-top:12px; padding:12px 16px; border-radius:10px; color:#1a1a1a; background:${motivos.length ? '#fff3cd' : '#d4edda'}; border-left:6px solid ${motivos.length ? '#e0a800' : '#28a745'}">
          <strong>${motivos.length ? '⚠️ La sección sube por:' : '✅ La tabla ya cumple con todo.'}</strong>
          ${motivos.map(m => `<div style="margin-top:6px">${m}</div>`).join('')}
        </div>${avisoParalelo}`;
    } catch (e) {
      det.innerHTML = '<p class="hint">Error en el cálculo: ' + e.message + '</p>';
      }
    }
    
     // Recalcular también al marcar/desmarcar la casilla ×1,25.
   ['section-material','section-method','section-insulation','section-loaded','section-current',
   'section-temp','section-group','section-sistema','section-uso','section-power','section-cos',
   'section-eta','section-motor','vd-length','vd-max','mot-ia','mot-cos-arr','mot-vd-arr',
'section-soil-temp','section-soil-res','section-depth','section-cables'].forEach(id=>{
    const el=$(id); if(!el)return;
    el.addEventListener('input',pintarIndustria);
    el.addEventListener('change',pintarIndustria);
  });
  ['vd-smin','vd-sfinal','rec-valor'].forEach(id=>{
    const el=$(id); if(el)new MutationObserver(pintarIndustria).observe(el,{childList:true,characterData:true,subtree:true});
  });
  detalles.forEach(d=>d.addEventListener('toggle',pintarIndustria));
  pintarIndustria();

})();
