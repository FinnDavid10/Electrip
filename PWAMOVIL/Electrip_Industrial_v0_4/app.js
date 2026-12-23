const $=id=>document.getElementById(id);
const fmt=(n,d=3)=>Number.isFinite(n)?n.toLocaleString('es-ES',{maximumFractionDigits:d,minimumFractionDigits:d}):'—';
const ops={'V=IR':{formula:'V = I × R',result:'V',inputs:['ohm-i','ohm-r']},'I=V/R':{formula:'I = V / R',result:'I',inputs:['ohm-v','ohm-r']},'R=V/I':{formula:'R = V / I',result:'R',inputs:['ohm-v','ohm-i']},'P=VI':{formula:'P = V × I',result:'P',inputs:['ohm-v','ohm-i']},'I=P/V':{formula:'I = P / V',result:'I',inputs:['ohm-p','ohm-v']},'V=P/I':{formula:'V = P / I',result:'V',inputs:['ohm-p','ohm-i']}};
const units={V:'V',I:'A',R:'Ω',P:'W'};
function updateOhmFields(){const op=ops[$('ohm-operation').value],active=new Set(op.inputs);['ohm-v','ohm-i','ohm-r','ohm-p'].forEach(id=>{$(id).disabled=!active.has(id)});$('ohm-formula').textContent=op.formula;updateOhm()}
function updateOhm(){const key=$('ohm-operation').value,op=ops[key];if(op.inputs.some(id=>$(id).value==='')){$('ohm-result').textContent='Introduce los datos';$('ohm-message').textContent='Rellena los dos campos activos.';return}if(op.inputs.some(id=>!Number.isFinite(Number($(id).value))||Number($(id).value)<0)){$('ohm-result').textContent='Datos no válidos';$('ohm-message').textContent='Introduce números iguales o superiores a cero.';return}const v=Number($('ohm-v').value),i=Number($('ohm-i').value),r=Number($('ohm-r').value),p=Number($('ohm-p').value);let result=NaN,msg='Cálculo realizado.';switch(key){case'V=IR':result=i*r;break;case'I=V/R':if(r===0)msg='La resistencia no puede ser cero.';else result=v/r;break;case'R=V/I':if(i===0)msg='La intensidad no puede ser cero.';else result=v/i;break;case'P=VI':result=v*i;break;case'I=P/V':if(v===0)msg='La tensión no puede ser cero.';else result=p/v;break;case'V=P/I':if(i===0)msg='La intensidad no puede ser cero.';else result=p/i;break}$('ohm-result').textContent=Number.isFinite(result)?`${fmt(result,4)} ${units[op.result]}`:'No se puede calcular';$('ohm-message').textContent=msg}
$('ohm-operation').addEventListener('change',updateOhmFields);['ohm-v','ohm-i','ohm-r','ohm-p'].forEach(id=>$(id).addEventListener('input',updateOhm));
function updateSignal(){const ma=Number($('signal').value),mn=Number($('range-min').value),mx=Number($('range-max').value);if(mx===mn||[$('signal').value,$('range-min').value,$('range-max').value].some(x=>x==='')){$('signal-percent').textContent='Revisa los datos';$('signal-value').textContent='—';return}const pct=(ma-4)/16*100;$('signal-percent').textContent=`${fmt(pct,1)} %${ma<4||ma>20?' · fuera de rango':''}`;$('signal-value').textContent=fmt(mn+pct/100*(mx-mn),2)}
['signal','range-min','range-max'].forEach(id=>$(id).addEventListener('input',updateSignal));
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===b));
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('hidden',v.id!==`view-${b.dataset.view}`));
  b.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});
  window.scrollTo({top:0,behavior:'smooth'});
}));
const sectionsData = window.SECTIONS_DATA || [];
const methodNames={A1:'A1',A2:'A2',B1:'B1',B2:'B2',C:'C',E:'E',F:'F'};
function lookupAmpacity(material,section,method,insulation,loaded){
 return sectionsData.find(x=>x.material===material&&x.section===section&&x.method===method&&x.insulation===insulation&&x.loaded===loaded);
}

// La tabla de intensidades de esta app está referenciada a 40 °C en aire.
// Los coeficientes siguientes se normalizan respecto al valor de 40 °C (= 1).
// Se parte de los factores ambientales IEC/UNE habituales para 30 °C de referencia.
const TEMP_FACTORS_30 = {
 PVC:  {10:1.22,15:1.17,20:1.12,25:1.06,30:1.00,35:0.94,40:0.87,45:0.79,50:0.71,55:0.61,60:0.50},
 XLPE: {10:1.15,15:1.12,20:1.08,25:1.04,30:1.00,35:0.96,40:0.91,45:0.87,50:0.82,55:0.76,60:0.71}
};
const GROUP_FACTORS = {1:1,2:0.80,3:0.70,4:0.65,5:0.60,6:0.57,7:0.54,8:0.52,9:0.50,12:0.45,16:0.41,20:0.38};
function getCorrectionFactors(){
 const m=$('section-method').value;
 if(m==='D1'||m==='D2') return getBuriedFactors(m);
 const insulation=$('section-insulation').value;
 const temp=Number($('section-temp').value);
 const group=Number($('section-group').value);
 const table=TEMP_FACTORS_30[insulation];
 const base40=table?.[40];
 const kTemp=table && base40 && Number.isFinite(temp) && table[temp]!=null ? table[temp]/base40 : NaN;
 const kGroup=GROUP_FACTORS[group] ?? NaN;
 return {kTemp,kGroup,kTotal:kTemp*kGroup,temp,group};
}
// ---- Enterrados (D1/D2) ----
// Temperatura del terreno (IEC 60364-5-52, ref. 20 °C). Se normaliza a 25 °C, que es la referencia de tu tabla.
const SOIL_TEMP_FACTORS = {
 PVC:  {10:1.10,15:1.05,20:1.00,25:0.95,30:0.89,35:0.84,40:0.77},
 XLPE: {10:1.07,15:1.04,20:1.00,25:0.96,30:0.93,35:0.89,40:0.85}
};
// Solo las condiciones de referencia valen 1. El resto se rellena con la misma fuente que la tabla.
const SOIL_RES_FACTORS   = {D1:{2.5:1}, D2:{2.5:1}};  // clave: K·m/W
const SOIL_DEPTH_FACTORS = {D1:{0.8:1}, D2:{0.8:1}};  // clave: m
const SOIL_GROUP_FACTORS = {D1:{1:1},   D2:{1:1}};    // clave: nº de circuitos
function getBuriedFactors(method){
 const insulation=$('section-insulation').value;
 const temp=Number($('section-soil-temp').value);
 const res=Number($('section-soil-res').value);
 const depth=Number($('section-depth').value);
 const group=Number($('section-group').value);
 const t=SOIL_TEMP_FACTORS[insulation];
 const kTemp=t&&t[25]&&t[temp]!=null ? t[temp]/t[25] : NaN;
 const kRes=SOIL_RES_FACTORS[method]?.[res] ?? NaN;
 const kDepth=SOIL_DEPTH_FACTORS[method]?.[depth] ?? NaN;
 const kGroup=SOIL_GROUP_FACTORS[method]?.[group] ?? NaN;
 return {kTemp,kGroup,kTotal:kTemp*kRes*kDepth*kGroup,temp,group};
}
function toggleSoilFields(){
 const d=['D1','D2'].includes($('section-method').value);
 $('box-temp-aire').style.display=d?'none':'';
 document.querySelectorAll('.box-suelo').forEach(el=>el.style.display=d?'':'none');
}
$('section-method').addEventListener('change',toggleSoilFields);
toggleSoilFields();
function updateSections(){
 const material=$('section-material').value;
 const method=$('section-method').value;
 const ins=$('section-insulation').value;
 const loaded=Number($('section-loaded').value);
 const raw=$('section-current').value;
 const current=Number(raw);
 const factors=getCorrectionFactors();
 const motor=$('section-motor').checked;
 const kMotor=motor?1.25:1;
 window.sectionKTotal=factors.kTotal;
 const tbody=$('ampacity-table').querySelector('tbody');
 tbody.replaceChildren();
 const materialRows=sectionsData.filter(x=>x.material===material);
 const rows=materialRows
  .filter(x=>x.method===method&&x.insulation===ins&&x.loaded===loaded&&x.ampacity!=null)
  .sort((a,b)=>a.section-b.section);
 const validInput=raw!==''&&Number.isFinite(current)&&current>0;
 const required=validInput?current*kMotor/factors.kTotal:NaN;
 const chosen=validInput&&Number.isFinite(required)?rows.find(x=>x.ampacity>=required):null;
 $('section-result').textContent=chosen?`${chosen.section} mm²`:'—';
 $('section-ampacity').textContent=chosen?`${fmt(chosen.ampacity,1)} A`:'—';
 $('section-column').textContent=chosen?`${chosen.method} · ${chosen.insulation} · ${chosen.loaded} conductores`:'—';
 $('section-corr').textContent=`k temperatura (base 40 °C): ${fmt(factors.kTemp,2)} · k agrupamiento: ${fmt(factors.kGroup,2)} · factor total: ${fmt(factors.kTotal,2)} · motor: ×${fmt(kMotor,2)}. Agrupamiento orientativo: depende de la disposición real de los cables.`;
 let message;
 if(raw==='') message='Introduce la intensidad de diseño.';
 else if(!Number.isFinite(current)||current<=0) message='Introduce una intensidad mayor que cero.';
 else if(!Number.isFinite(factors.kTotal)||factors.kTotal<=0) message='No se han podido calcular los factores de corrección.';
 else if(!materialRows.length) message=`No hay intensidades tabuladas para ${material}. En el archivo de datos actual solo hay registros de cobre; no se puede dimensionar aluminio.`;
 else if(chosen) message=`Sección seleccionada con Iz tabulada ≥ ${fmt(required,2)} A. Intensidad requerida corregida: ${fmt(required,2)} A (Ib ${fmt(current,2)} A × ${fmt(kMotor,2)} ÷ ${fmt(factors.kTotal,3)}).`;
 else message=`No hay sección tabulada suficiente para ${fmt(required,2)} A con esta combinación. Revisa método, aislamiento, conductores cargados y factores.`;
 $('section-message').textContent=message;
 const sections=[...new Set(materialRows.map(x=>x.section))].sort((a,b)=>a-b);
 for(const sec of sections){
  const row=lookupAmpacity(material,sec,method,ins,loaded);
  const vacio=!row||row.ampacity==null;
  const tr=document.createElement('tr');
  [material,`${sec} mm²`,method,ins,`${loaded}`,vacio?'-':`${row.ampacity} A`].forEach((val,idx)=>{
   const td=document.createElement('td');td.textContent=val;
   if(idx===5&&vacio)td.className='empty-cell';
   tr.append(td);
  });
  tbody.append(tr);
 }
}
['section-material','section-method','section-insulation','section-loaded','section-current','section-temp','section-group','section-motor'].forEach(id=>{
 const el=$(id); if(!el)return;
 el.addEventListener('change',updateSections);
 el.addEventListener('input',updateSections);
});
function connection(){$('connection').textContent=navigator.onLine?'En línea':'Sin conexión'}window.addEventListener('online',connection);window.addEventListener('offline',connection);
if('serviceWorker'in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
updateOhmFields();updateSignal();updateSections();connection();
