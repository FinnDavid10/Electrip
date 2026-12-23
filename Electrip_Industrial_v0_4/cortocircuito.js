/**
 * Cálculo de cortocircuito simplificado en BT.
 * Resultados orientativos: no equivale a un cálculo completo
 * conforme a UNE-EN 60909.
 */

function calcularCortocircuito({
    tipoRed = 'TRIFASICA_400V',
    potenciaTR_kVA = 400,
    uccPercent = 4,
    material = 'cobre',
    seccion_mm2 = 10,
    longitud_m = 45,
    seccionAcometida_mm2 = 10,
    longitudAcometida_m = 0
}) {
    const Un = tipoRed === 'TRIFASICA_400V' ? 400 : 230;
    const Uph = 230;

    const rho = material === 'cobre' ? 0.0225 : 0.036;
    const x_lineal = 0.00008;

    // Impedancia del transformador
    const Sn_VA = potenciaTR_kVA * 1000;
    const Z_tr = (Math.pow(Un, 2) / Sn_VA) * (uccPercent / 100);
    const R_tr = 0.2 * Z_tr;
    const X_tr = 0.98 * Z_tr;

    // Icc máxima en bornas del transformador
    const Icc_max_TR =
        (Sn_VA / (Math.sqrt(3) * Un * (uccPercent / 100))) / 1000;

    // Impedancia de la línea
    const R_cable = rho * (longitud_m / seccion_mm2);
    const X_cable = x_lineal * longitud_m;

    // Cable de la acometida (del trafo hasta el cuadro)
    const R_acometida = rho * (longitudAcometida_m / seccionAcometida_mm2);
    const X_acometida = x_lineal * longitudAcometida_m;

    const R_total = R_tr + (2 * R_acometida) + (2 * R_cable);
    const X_total = X_tr + (2 * X_acometida) + (2 * X_cable);
    const Z_total = Math.sqrt(
        Math.pow(R_total, 2) + Math.pow(X_total, 2)
    );

    // Icc mínima al final de línea
    const Icc_min_final_A = (0.95 * Uph) / Z_total;

    return {
        Icc_max_TR_kA: Icc_max_TR.toFixed(2),
        Icc_min_final_A: Math.round(Icc_min_final_A),
        Icc_min_final_kA: (Icc_min_final_A / 1000).toFixed(3),
        Z_total_ohm: Z_total.toFixed(4)
    };
}


// Conexión con la calculadora HTML
document.addEventListener('DOMContentLoaded', function () {

    const trafo = document.getElementById('icc-tr');
    const seccion = document.getElementById('icc-seccion');
    const longitud = document.getElementById('icc-longitud');
    

    const resultadoMax = document.getElementById('res-icc-max');
    const resultadoMin = document.getElementById('res-icc-min');
    const sistemaAcometida = document.getElementById('icc-sistema-acometida');
    const seccionAcometida = document.getElementById('icc-seccion-acometida');
    const longitudAcometida = document.getElementById('icc-longitud-acometida');
    const resultadoCabecera = document.getElementById('res-icc-cabecera');
    const resultadoPoderCorte = document.getElementById('res-poder-corte');
    const avisoPoderCorte = document.getElementById('aviso-poder-corte');

    if (!trafo || !seccion || !longitud || !resultadoMax || !resultadoMin) {
        console.error('Calculadora de cortocircuito: no se encuentran todos los elementos HTML.');
        return;
    }

    function actualizarCortocircuito() {

        const potencia = Number(trafo.value);
        const seccionValor = Number(seccion.value);
        const longitudValor = Number(longitud.value);

        if (
            !Number.isFinite(potencia) || potencia <= 0 ||
            !Number.isFinite(seccionValor) || seccionValor <= 0 ||
            !Number.isFinite(longitudValor) || longitudValor <= 0
        ) {
            resultadoMax.textContent = '--';
            resultadoMin.textContent = '--';
            return;
        }
        const seccionAcometidaValor = seccionAcometida ? Number(seccionAcometida.value) : 10;
        const longitudAcometidaValor = longitudAcometida ? Number(longitudAcometida.value) : 0;

         const resultado = calcularCortocircuito({
            potenciaTR_kVA: potencia,
            seccion_mm2: seccionValor,
            longitud_m: longitudValor,
            seccionAcometida_mm2: seccionAcometidaValor > 0 ? seccionAcometidaValor : 10,
            longitudAcometida_m: longitudAcometidaValor >= 0 ? longitudAcometidaValor : 0
        });

        resultadoMax.textContent = resultado.Icc_max_TR_kA + ' kA';
        resultadoMin.textContent = resultado.Icc_min_final_A + ' A';
    }

    [trafo, seccion, longitud, seccionAcometida, longitudAcometida].forEach(elemento => {
        if (elemento) {
            elemento.addEventListener('input', actualizarCortocircuito);
            elemento.addEventListener('change', actualizarCortocircuito);
        }
    });
/**
 * Icc máxima en el cuadro de vivienda (donde va el IGA).
 * Suma el transformador + el cable de la acometida.
 */
function calcularIccCabecera({
    potenciaTR_kVA = 400,
    uccPercent = 4,
    sistema = 'MONOFASICA',
    seccionAcometida_mm2 = 16,
    longitudAcometida_m = 30
}) {
    const tensionLinea = 400;
    const tensionFase = 230;
    const factorTensionMaxima = 1.05; // la norma pide 1,05 para la Icc máxima

    // Cable en frío = menos resistencia = Icc más alta (caso peor)
    const resistividadCobreFrio = 0.018;
    const reactanciaPorMetro = 0.00008;

    // Transformador
    const potenciaVA = potenciaTR_kVA * 1000;
    const impedanciaTrafo = (Math.pow(tensionLinea, 2) / potenciaVA) * (uccPercent / 100);
    const resistenciaTrafo = 0.2 * impedanciaTrafo;
    const reactanciaTrafo = 0.98 * impedanciaTrafo;

    // Cable de la acometida
    const resistenciaAcometida = resistividadCobreFrio * (longitudAcometida_m / seccionAcometida_mm2);
    const reactanciaAcometida = reactanciaPorMetro * longitudAcometida_m;

    let iccCabecera_A;

    if (sistema === 'TRIFASICA') {
        // Cortocircuito trifásico: pasa por 1 cable por fase
        const resistenciaTotal = resistenciaTrafo + resistenciaAcometida;
        const reactanciaTotal = reactanciaTrafo + reactanciaAcometida;
        const impedanciaTotal = Math.sqrt(Math.pow(resistenciaTotal, 2) + Math.pow(reactanciaTotal, 2));
        iccCabecera_A = (factorTensionMaxima * tensionLinea) / (Math.sqrt(3) * impedanciaTotal);
    } else {
        // Cortocircuito fase-neutro: la corriente va y vuelve, 2 cables
        const resistenciaTotal = resistenciaTrafo + 2 * resistenciaAcometida;
        const reactanciaTotal = reactanciaTrafo + 2 * reactanciaAcometida;
        const impedanciaTotal = Math.sqrt(Math.pow(resistenciaTotal, 2) + Math.pow(reactanciaTotal, 2));
        iccCabecera_A = (factorTensionMaxima * tensionFase) / impedanciaTotal;
    }

    const iccCabecera_kA = iccCabecera_A / 1000;

    // Poderes de corte normalizados (kA): el primero que llegue
    const poderesNormalizados_kA = [6, 10, 15, 20, 25, 36, 50];
    const poderCorteRecomendado_kA =
        poderesNormalizados_kA.find(valor => valor >= iccCabecera_kA) || 50;

    return {
        iccCabecera_kA: iccCabecera_kA.toFixed(2),
        poderCorteRecomendado_kA: poderCorteRecomendado_kA
    };
}
    function actualizarCabecera() {
        if (!sistemaAcometida || !seccionAcometida || !longitudAcometida ||
            !resultadoCabecera || !resultadoPoderCorte) {
            return;
        }

        const potencia = Number(trafo.value);
        const seccionValor = Number(seccionAcometida.value);
        const longitudValor = Number(longitudAcometida.value);

               if (!(potencia > 0) || !(seccionValor > 0) || !(longitudValor >= 0)) {
            resultadoCabecera.textContent = '--';
            resultadoPoderCorte.textContent = '--';
            if (avisoPoderCorte) avisoPoderCorte.style.display = 'none';
            return;
        }

        const resultado = calcularIccCabecera({
            potenciaTR_kVA: potencia,
            sistema: sistemaAcometida.value,
            seccionAcometida_mm2: seccionValor,
            longitudAcometida_m: longitudValor
        });

        resultadoCabecera.textContent = resultado.iccCabecera_kA + ' kA';
        resultadoPoderCorte.textContent = resultado.poderCorteRecomendado_kA + ' kA';
                // Aviso si la Icc está muy cerca del poder de corte
        const iccCabeceraNumero = Number(resultado.iccCabecera_kA);
        const porcentajeUsoPoderCorte =
            (iccCabeceraNumero / resultado.poderCorteRecomendado_kA) * 100;

        if (avisoPoderCorte) {
            if (porcentajeUsoPoderCorte > 80) {
                avisoPoderCorte.style.display = 'block';
                avisoPoderCorte.textContent =
                    '⚠️ Justo: la Icc es el ' + Math.round(porcentajeUsoPoderCorte) +
                    ' % del poder de corte. Mide la Icc real con un comprobador de bucle o sube al siguiente poder de corte.';
            } else {
                avisoPoderCorte.style.display = 'none';
            }
        }
    }

    [trafo, sistemaAcometida, seccionAcometida, longitudAcometida].forEach(elemento => {
        if (elemento) {
            elemento.addEventListener('input', actualizarCabecera);
            elemento.addEventListener('change', actualizarCabecera);
        }
    });

    actualizarCabecera();
    // Calcular al abrir la página
    actualizarCortocircuito();
});