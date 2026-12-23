// Diámetro interior aproximado del tubo corrugado (mm) - ajustar a tu fabricante
const CT_TUBOS = { "M16": 10.7, "M20": 14.1, "M25": 18.3, "M32": 24.3, "M40": 32, "M50": 39.6, "M63": 52 };

// Diámetro exterior aproximado del cable H07V-K (mm) - ajustar a tu fabricante
const CT_CABLES = { "1.5": 3.0, "2.5": 3.7, "4": 4.3, "6": 4.9, "10": 6.6, "16": 7.9 };

(function () {
  const selTubo = document.getElementById("ct-tubo");
  const selCable = document.getElementById("ct-cable");
  const inpNum = document.getElementById("ct-num");
  if (!selTubo || !selCable || !inpNum) return;

  const area = d => Math.PI * (d / 2) ** 2;

  Object.keys(CT_TUBOS).forEach(k => selTubo.add(new Option(k, k)));
  Object.keys(CT_CABLES).forEach(k => selCable.add(new Option(k.replace(".", ",") + " mm²", k)));
  selTubo.value = "M20";
  selCable.value = "2.5";

  function calcular() {
    const aTubo = area(CT_TUBOS[selTubo.value]);
    const aCable = area(CT_CABLES[selCable.value]);
    const n = parseInt(inpNum.value, 10) || 0;

    const max = Math.floor(aTubo / 3 / aCable);
    const ocup = (n * aCable / aTubo) * 100;
    const ok = ocup <= 33.3;

    document.getElementById("ct-max").textContent = max + " cables";
    document.getElementById("ct-ocup").textContent = ocup.toFixed(1).replace(".", ",") + " %";
    document.getElementById("ct-estado").textContent = ok ? "✅ Cumple (≤ 33 %)" : "❌ No cumple, usa un tubo mayor";
  }

  [selTubo, selCable, inpNum].forEach(el => {
    el.addEventListener("input", calcular);
    el.addEventListener("change", calcular);
  });
  calcular();
})();