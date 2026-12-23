// ===== Consumo de un electrodoméstico =====
function consCalcular() {
  const val = id => parseFloat(document.getElementById(id).value);
  const fmt = n => (Math.round(n * 1000) / 1000).toString().replace('.', ',');
  const eur = n => n.toFixed(2).replace('.', ',') + ' €';
  const pasos = document.getElementById('consPasos');
  const porCiclo = document.getElementById('consModo').value === 'ciclo';

  // Enseña solo los campos del modo elegido
  document.getElementById('consBloqueCont').classList.toggle('hidden', porCiclo);
  document.getElementById('consBloqueCiclo').classList.toggle('hidden', !porCiclo);

  const vaciar = msg => {
    ['consMes', 'consCosteMes', 'consAnio', 'consCosteAnio'].forEach(id => document.getElementById(id).textContent = '—');
    pasos.innerHTML = '<li>' + msg + '</li>';
  };

  const precio = val('consPrecio');
  let kwhMes, lineas;

  if (porCiclo) {
    const kwhCiclo = val('consKwhCiclo');
    const ciclos = val('consCiclos');
    if ([kwhCiclo, ciclos, precio].some(isNaN)) return vaciar('Rellena todos los datos para ver los pasos.');
    if (kwhCiclo < 0 || ciclos < 0 || precio < 0) return vaciar('Los valores no pueden ser negativos.');
    kwhMes = kwhCiclo * ciclos;
    lineas = `
      <li><b>Coste de un ciclo:</b> ${fmt(kwhCiclo)} × ${fmt(precio)} = <b>${eur(kwhCiclo * precio)}</b></li>
      <li><b>Energía al mes:</b> ${fmt(kwhCiclo)} kWh × ${fmt(ciclos)} ciclos = <b>${fmt(kwhMes)} kWh</b></li>`;
  } else {
    const P = val('consP'), h = val('consH'), dias = val('consD');
    if ([P, h, dias, precio].some(isNaN)) return vaciar('Rellena todos los datos para ver los pasos.');
    if (P < 0 || h < 0 || dias < 0 || precio < 0) return vaciar('Los valores no pueden ser negativos.');
    if (h > 24) return vaciar('Un día solo tiene 24 horas.');
    if (dias > 31) return vaciar('Un mes tiene como máximo 31 días.');
    const kwhDia = P * h / 1000;
    kwhMes = kwhDia * dias;
    lineas = `
      <li><b>Energía al día:</b> ${fmt(P)} W × ${fmt(h)} h / 1000 = <b>${fmt(kwhDia)} kWh</b></li>
      <li><b>Energía al mes:</b> ${fmt(kwhDia)} × ${fmt(dias)} días = <b>${fmt(kwhMes)} kWh</b></li>`;
  }

  const kwhAnio = kwhMes * 12;
  document.getElementById('consMes').textContent = fmt(kwhMes) + ' kWh';
  document.getElementById('consCosteMes').textContent = eur(kwhMes * precio);
  document.getElementById('consAnio').textContent = fmt(kwhAnio) + ' kWh';
  document.getElementById('consCosteAnio').textContent = eur(kwhAnio * precio);

  pasos.innerHTML = lineas + `
    <li><b>Energía al año:</b> ${fmt(kwhMes)} × 12 = <b>${fmt(kwhAnio)} kWh</b></li>
    <li><b>Coste al mes:</b> ${fmt(kwhMes)} × ${fmt(precio)} = <b>${eur(kwhMes * precio)}</b></li>
    <li><b>Coste al año:</b> ${fmt(kwhAnio)} × ${fmt(precio)} = <b>${eur(kwhAnio * precio)}</b></li>`;
}

// Se recalcula al escribir o cambiar cualquier campo
['consModo', 'consP', 'consH', 'consD', 'consKwhCiclo', 'consCiclos', 'consPrecio'].forEach(id => {
  document.getElementById(id).addEventListener('input', consCalcular);
});
consCalcular();

// Estado inicial
function calcularIGA() {
  const ampInput = document.getElementById('iga-amp');
  const tipoInput = document.getElementById('iga-tipo');
  const cosInput = document.getElementById('iga-cos');
  
  const resResult = document.getElementById('iga-result');
  const resKw = document.getElementById('iga-kw');
  const resKva = document.getElementById('iga-kva');
  const stepsList = document.getElementById('iga-steps');

  if (!ampInput || !tipoInput || !cosInput || !stepsList) return;

  const amp = parseFloat(ampInput.value);
  const tipo = tipoInput.value;
  const cosFi = parseFloat(cosInput.value);

  const isMono = tipo === 'mono';
  const tension = isMono ? 230 : 400;

  // Cálculos
  const va = isMono ? amp * tension : amp * tension * Math.sqrt(3);
  const watts = va * cosFi;
  const kw = watts / 1000;
  const kva = va / 1000;

  // Formateadores locales
  const fmtInt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
  const fmtDec = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Actualizar tarjetas de resultado
  resResult.innerText = fmtInt.format(Math.round(watts)) + ' W';
  resKw.innerText = fmtDec.format(kw) + ' kW';
  resKva.innerText = fmtDec.format(kva) + ' kVA';

  // Generar pasos detallados (mismo estilo que ohm.js/monofasica.js)
  let htmlPasos = '';

  if (isMono) {
    htmlPasos += `<li><b>1. Potencia aparente (S):</b> S = V × I = ${tension} V × ${amp} A = <b>${fmtInt.format(Math.round(va))} VA</b> (${fmtDec.format(kva)} kVA)</li>`;
    htmlPasos += `<li><b>2. Potencia activa (P):</b> P = S × cos φ = ${fmtInt.format(Math.round(va))} VA × ${fmtDec.format(cosFi)} = <b>${fmtInt.format(Math.round(watts))} W</b></li>`;
  } else {
    htmlPasos += `<li><b>1. Potencia aparente (S):</b> S = √3 × U × I = 1,732 × ${tension} V × ${amp} A = <b>${fmtInt.format(Math.round(va))} VA</b> (${fmtDec.format(kva)} kVA)</li>`;
    htmlPasos += `<li><b>2. Potencia activa (P):</b> P = S × cos φ = ${fmtInt.format(Math.round(va))} VA × ${fmtDec.format(cosFi)} = <b>${fmtInt.format(Math.round(watts))} W</b></li>`;
  }

  htmlPasos += `<li><b>3. Conversión a kW:</b> ${fmtInt.format(Math.round(watts))} W / 1000 = <b>${fmtDec.format(kw)} kW</b></li>`;

  stepsList.innerHTML = htmlPasos;
}

// Inicialización de eventos
document.addEventListener('DOMContentLoaded', () => {
  const ampInput = document.getElementById('iga-amp');
  const tipoInput = document.getElementById('iga-tipo');
  const cosInput = document.getElementById('iga-cos');

  if (ampInput) ampInput.addEventListener('change', calcularIGA);
  if (tipoInput) tipoInput.addEventListener('change', calcularIGA);
  if (cosInput) cosInput.addEventListener('change', calcularIGA);

  calcularIGA();
});
