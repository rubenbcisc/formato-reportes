(function () {
  'use strict';

  function getEl(id) { return document.getElementById(id); }
  function qs(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qsa(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }

  let units = [];

  const headerFields = ['professor', 'reportType', 'semester', 'periodStart', 'periodEnd', 'career', 'groupKey', 'subject'];

  /* ─── helpers ─── */
  function intVal(v) { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; }

  function computeRow(a, o, r, ex, d, f) {
    const accredited = o + r + ex;
    const C = a > 0 ? Math.round((accredited / a) * 100) : 0;
    const E = a > 0 ? Math.round((d / a) * 100) : 0;
    const G = a > 0 ? Math.round((f / a) * 100) : 0;
    return { accredited, C, E, G };
  }

  function getHeaderData() {
    const data = {};
    headerFields.forEach(f => {
      const el = getEl(f);
      data[f] = el ? el.value : '';
    });
    return data;
  }

  function setHeaderData(data) {
    headerFields.forEach(f => {
      const el = getEl(f);
      if (el && data[f] !== undefined) el.value = data[f];
    });
  }

  /* ─── render units ─── */
  function renderUnits() {
    const container = getEl('unitsContainer');
    const emptyState = getEl('emptyState');

    if (units.length === 0) {
      container.innerHTML = '';
      container.appendChild(emptyState);
      emptyState.style.display = 'block';
      getEl('totalsSection').style.display = 'none';
      return;
    }

    emptyState.style.display = 'none';
    const list = document.createElement('div');
    list.className = 'units-list';

    units.forEach((unit, idx) => {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.dataset.index = idx;

      const { C, E, G, accredited } = computeRow(
        intVal(unit.A), intVal(unit.O), intVal(unit.R), intVal(unit.EX),
        intVal(unit.D), intVal(unit.F)
      );

      card.innerHTML = `
        <div class="unit-card-header">
          <span>Unidad <span class="unit-num">${unit.unitNum || (idx + 1)}</span></span>
          <button class="unit-delete" data-index="${idx}" aria-label="Eliminar unidad">&times;</button>
        </div>
        <div class="unit-card-body">
          <div class="field-group label-a">
            <label>A &mdash; Total alumnos</label>
            <input type="number" min="0" class="unit-input unit-a" data-index="${idx}" value="${unit.A || ''}" placeholder="0">
          </div>
          <div class="field-group label-o">
            <label>O &mdash; Ordinario</label>
            <input type="number" min="0" class="unit-input unit-o" data-index="${idx}" value="${unit.O || ''}" placeholder="0">
          </div>
          <div class="field-group label-r">
            <label>R &mdash; Regularización</label>
            <input type="number" min="0" class="unit-input unit-r" data-index="${idx}" value="${unit.R || ''}" placeholder="0">
          </div>
          <div class="field-group label-ex">
            <label>EX &mdash; Extraordinario</label>
            <input type="number" min="0" class="unit-input unit-ex" data-index="${idx}" value="${unit.EX || ''}" placeholder="0">
          </div>
          <div class="field-group label-c">
            <label>C &mdash; % Acreditados</label>
            <div class="computed ${C >= 60 ? 'success' : 'warning'}">${C}%</div>
          </div>
          <div class="field-group label-d">
            <label>D &mdash; No acreditados</label>
            <input type="number" min="0" class="unit-input unit-d" data-index="${idx}" value="${unit.D || ''}" placeholder="0">
          </div>
          <div class="field-group label-e">
            <label>E &mdash; % No acreditados</label>
            <div class="computed">${E}%</div>
          </div>
          <div class="field-group label-f">
            <label>F &mdash; Desertores</label>
            <input type="number" min="0" class="unit-input unit-f" data-index="${idx}" value="${unit.F || ''}" placeholder="0">
          </div>
          <div class="field-group label-g">
            <label>G &mdash; % Desertores</label>
            <div class="computed">${G}%</div>
          </div>
          <div class="field-group label-h">
            <label>H &mdash; Promedio</label>
            <input type="number" step="0.1" min="0" max="100" class="unit-input unit-h" data-index="${idx}" value="${unit.H || ''}" placeholder="0.0">
          </div>
        </div>
      `;

      list.appendChild(card);
    });

    container.innerHTML = '';
    container.appendChild(list);
    getEl('totalsSection').style.display = 'block';

    updateTotals();
    bindUnitEvents();
  }

  /* ─── bind unit input events ─── */
  function bindUnitEvents() {
    qsa('.unit-input').forEach(inp => {
      inp.addEventListener('input', onUnitInput);
    });
    qsa('.unit-delete').forEach(btn => {
      btn.addEventListener('click', function () {
        const idx = parseInt(this.dataset.index, 10);
        units.splice(idx, 1);
        autoSave();
        renderUnits();
        showToast('Unidad eliminada');
      });
    });
  }

  function onUnitInput() {
    const idx = parseInt(this.dataset.index, 10);
    const cls = this.className;
    const val = this.value;

    if (cls.includes('unit-a')) units[idx].A = val;
    else if (cls.includes('unit-o')) units[idx].O = val;
    else if (cls.includes('unit-r')) units[idx].R = val;
    else if (cls.includes('unit-ex')) units[idx].EX = val;
    else if (cls.includes('unit-d')) units[idx].D = val;
    else if (cls.includes('unit-f')) units[idx].F = val;
    else if (cls.includes('unit-h')) units[idx].H = val;

    const u = units[idx];
    const { C, E, G } = computeRow(
      intVal(u.A), intVal(u.O), intVal(u.R), intVal(u.EX),
      intVal(u.D), intVal(u.F)
    );

    const card = this.closest('.unit-card');
    if (card) {
      const computedDivs = qsa('.computed', card);
      if (computedDivs[0]) {
        computedDivs[0].textContent = C + '%';
        computedDivs[0].className = 'computed ' + (C >= 60 ? 'success' : 'warning');
      }
      if (computedDivs[1]) computedDivs[1].textContent = E + '%';
      if (computedDivs[2]) computedDivs[2].textContent = G + '%';
    }

    updateTotals();
    autoSave();
  }

  /* ─── totals ─── */
  function updateTotals() {
    let sumA = 0, sumAccredited = 0, sumD = 0, sumF = 0, sumH = 0, countH = 0;

    units.forEach(u => {
      const a = intVal(u.A);
      const o = intVal(u.O);
      const r = intVal(u.R);
      const ex = intVal(u.EX);
      const d = intVal(u.D);
      const f = intVal(u.F);
      const h = parseFloat(u.H);
      const { accredited } = computeRow(a, o, r, ex, d, f);

      sumA += a;
      sumAccredited += accredited;
      sumD += d;
      sumF += f;
      if (!isNaN(h) && h > 0) { sumH += h; countH++; }
    });

    getEl('totalA').textContent = sumA;
    getEl('totalAccredited').textContent = sumAccredited;
    getEl('totalC').textContent = sumA > 0 ? Math.round((sumAccredited / sumA) * 100) + '%' : '0%';
    getEl('totalD').textContent = sumD;
    getEl('totalE').textContent = sumA > 0 ? Math.round((sumD / sumA) * 100) + '%' : '0%';
    getEl('totalF').textContent = sumF;
    getEl('totalG').textContent = sumA > 0 ? Math.round((sumF / sumA) * 100) + '%' : '0%';
    getEl('totalH').textContent = countH > 0 ? (sumH / countH).toFixed(1) : '0';
  }

  /* ─── add unit ─── */
  function addUnit() {
    const lastNum = units.length > 0
      ? Math.max(...units.map(u => parseInt(u.unitNum, 10) || 0))
      : 0;
    units.push({
      unitNum: lastNum + 1,
      A: '', O: '', R: '', EX: '', D: '', F: '', H: ''
    });
    renderUnits();
    autoSave();
    showToast('Unidad agregada');

    setTimeout(() => {
      const inputs = qsa('.unit-input');
      if (inputs.length > 0) inputs[inputs.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  }

  /* ─── persist ─── */
  function autoSave() {
    try {
      const data = { header: getHeaderData(), units: units };
      localStorage.setItem('itcmReport', JSON.stringify(data));
    } catch (e) { /* ignore */ }
  }

  function loadSaved() {
    try {
      const raw = localStorage.getItem('itcmReport');
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (data.header) setHeaderData(data.header);
      if (data.units && Array.isArray(data.units)) {
        units = data.units;
        renderUnits();
      }
      return true;
    } catch (e) { return false; }
  }

  /* ─── save notification ─── */
  function manualSave() {
    autoSave();
    showToast('Reporte guardado');
  }

  /* ─── clear / new ─── */
  function clearAll() {
    if (units.length === 0) return;
    if (!confirm('¿Crear un nuevo reporte? Se perderán los datos actuales.')) return;
    headerFields.forEach(f => {
      const el = getEl(f);
      if (el) {
        if (el.type === 'select-one') el.value = 'parcial';
        else el.value = '';
      }
    });
    units = [];
    renderUnits();
    localStorage.removeItem('itcmReport');
    showToast('Nuevo reporte listo');
  }

  /* ─── toast ─── */
  let toastTimer = null;
  function showToast(msg) {
    const t = getEl('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ─── export PDF ─── */
  function exportPDF() {
    if (units.length === 0) {
      showToast('Agrega al menos una unidad');
      return;
    }

    const header = getHeaderData();
    if (!header.professor.trim()) {
      showToast('Favor de capturar el nombre del profesor');
      return;
    }

    showToast('Generando PDF...');

    const printWin = window.open('', '_blank');
    if (!printWin) {
      showToast('Permite ventanas emergentes para exportar PDF');
      return;
    }

    const doc = buildPrintDocument(header);
    printWin.document.write(doc);
    printWin.document.close();

    setTimeout(() => {
      printWin.focus();
      printWin.print();
    }, 500);
  }

  function buildPrintDocument(header) {
    const rowsHtml = units.map((u, idx) => {
      const a = intVal(u.A);
      const o = intVal(u.O);
      const r = intVal(u.R);
      const ex = intVal(u.EX);
      const d = intVal(u.D);
      const f = intVal(u.F);
      const h = u.H || '';
      const { C, E, G, accredited } = computeRow(a, o, r, ex, d, f);

      const oVal = o > 0 ? o : '';
      const rVal = r > 0 ? r : '';
      const exVal = ex > 0 ? ex : '';
      const dVal = d > 0 ? d : '';
      const fVal = f > 0 ? f : '';

      return `<tr>
        <td>${u.unitNum || (idx + 1)}</td>
        <td>${a || ''}</td>
        <td>${oVal}</td>
        <td>${rVal}</td>
        <td>${exVal}</td>
        <td>${accredited || ''}</td>
        <td>${C}%</td>
        <td>${dVal}</td>
        <td>${E}%</td>
        <td>${fVal}</td>
        <td>${G}%</td>
        <td>${h}</td>
      </tr>`;
    }).join('');

    let sumA = 0, sumAccredited = 0, sumD = 0, sumF = 0;
    let sumH = 0, countH = 0;
    units.forEach(u => {
      const a = intVal(u.A);
      const o = intVal(u.O);
      const r = intVal(u.R);
      const ex = intVal(u.EX);
      const d = intVal(u.D);
      const f = intVal(u.F);
      const h = parseFloat(u.H);
      sumA += a;
      sumAccredited += (o + r + ex);
      sumD += d;
      sumF += f;
      if (!isNaN(h) && h > 0) { sumH += h; countH++; }
    });
    const totalC = sumA > 0 ? Math.round((sumAccredited / sumA) * 100) + '%' : '0%';
    const totalE = sumA > 0 ? Math.round((sumD / sumA) * 100) + '%' : '0%';
    const totalG = sumA > 0 ? Math.round((sumF / sumA) * 100) + '%' : '0%';
    const totalH = countH > 0 ? (sumH / countH).toFixed(1) : '';

    const today = new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });

    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<style>
  @page { margin: 20mm 15mm; size: letter; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 11pt; color: #000; padding: 20px; }
  .header { text-align: center; margin-bottom: 18px; border-bottom: 2px solid #1a4b7a; padding-bottom: 12px; }
  .header h1 { font-size: 14pt; color: #1a4b7a; margin-bottom: 2px; }
  .header .sub { font-size: 9pt; color: #555; }
  .info-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 9.5pt; }
  .info-table td { padding: 3px 6px; vertical-align: top; }
  .info-table .label { font-weight: 700; color: #1a4b7a; width: 1%; white-space: nowrap; padding-right: 8px; }
  .info-table .value { border-bottom: 1px solid #ccc; min-width: 120px; }
  table.data { width: 100%; border-collapse: collapse; font-size: 9pt; margin-bottom: 14px; }
  table.data th { background: #1a4b7a; color: #fff; padding: 5px 4px; text-align: center; font-weight: 600; font-size: 8pt; }
  table.data td { padding: 4px 4px; text-align: center; border: 1px solid #bbb; }
  table.data tr:nth-child(even) { background: #f5f7fa; }
  table.data .total-row { background: #e8edf4 !important; font-weight: 700; }
  .legend { font-size: 8pt; color: #444; margin-top: 14px; border-top: 1px solid #ccc; padding-top: 10px; }
  .legend p { margin-bottom: 3px; }
  .legend .label { font-weight: 700; }
  .signatures { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 10px; }
  .signature-box { text-align: center; width: 45%; }
  .signature-box .line { border-top: 1px solid #000; padding-top: 6px; margin-top: 50px; font-weight: 700; font-size: 9pt; }
  .footer { text-align: center; font-size: 7.5pt; color: #888; margin-top: 20px; border-top: 1px solid #ddd; padding-top: 6px; }
  .printed-date { text-align: right; font-size: 8pt; color: #777; margin-bottom: 8px; }
</style>
</head>
<body>

<div class="header">
  <h1>Formato para el Reporte de Evaluaci&oacute;n</h1>
  <div class="sub">Instituto Tecnol&oacute;gico de Cd. Madero &mdash; Subdirecci&oacute;n Acad&eacute;mica</div>
  <div class="sub">Departamento de Sistemas y Computaci&oacute;n</div>
</div>

<div class="printed-date">Impreso: ${today}</div>

<table class="info-table">
  <tr>
    <td class="label">PROFESOR(A):</td>
    <td class="value" colspan="3">${escHtml(header.professor)}</td>
    <td class="label">REPORTE:</td>
    <td class="value">${header.reportType === 'final' ? 'FINAL' : 'PARCIAL'} ( ${header.reportType === 'final' ? 'X' : ''} ) PARCIAL ( ${header.reportType === 'parcial' ? 'X' : ''} )</td>
  </tr>
  <tr>
    <td class="label">SEMESTRE:</td>
    <td class="value">${escHtml(header.semester)}</td>
    <td class="label">PER&Iacute;ODO:</td>
    <td class="value">${escHtml(header.periodStart)} AL ${escHtml(header.periodEnd)}</td>
    <td class="label">CARRERA:</td>
    <td class="value">${escHtml(header.career)}</td>
  </tr>
  <tr>
    <td class="label">CLAVE GRUPO:</td>
    <td class="value">${escHtml(header.groupKey)}</td>
    <td class="label">ASIGNATURA:</td>
    <td class="value" colspan="3">${escHtml(header.subject)}</td>
  </tr>
</table>

<table class="data">
  <thead>
    <tr>
      <th>UNIDAD</th>
      <th>A<br>TOTAL</th>
      <th colspan="3">B (ACREDITADOS)</th>
      <th>ACR.</th>
      <th>C<br>% ACR.</th>
      <th>D<br>NO ACR.</th>
      <th>E<br>% NO ACR.</th>
      <th>F<br>DES.</th>
      <th>G<br>% DES.</th>
      <th>H<br>PROM.</th>
    </tr>
    <tr>
      <th></th>
      <th></th>
      <th>O</th>
      <th>R</th>
      <th>EX</th>
      <th></th>
      <th></th>
      <th></th>
      <th></th>
      <th></th>
      <th></th>
      <th></th>
    </tr>
  </thead>
  <tbody>
    ${rowsHtml}
    <tr class="total-row">
      <td><strong>TOTAL</strong></td>
      <td><strong>${sumA}</strong></td>
      <td></td>
      <td></td>
      <td></td>
      <td><strong>${sumAccredited}</strong></td>
      <td><strong>${totalC}</strong></td>
      <td><strong>${sumD}</strong></td>
      <td><strong>${totalE}</strong></td>
      <td><strong>${sumF}</strong></td>
      <td><strong>${totalG}</strong></td>
      <td><strong>${totalH}</strong></td>
    </tr>
  </tbody>
</table>

<div class="legend">
  <p><span class="label">A</span> = TOTAL DE ESTUDIANTES POR MATERIA</p>
  <p><span class="label">B</span> = No. DE ESTUDIANTES ACREDITADOS (O= ORDINARIO, R= REGULARIZACI&Oacute;N, EX= EXTRAORDINARIO)</p>
  <p><span class="label">C</span> = % DE ESTUDIANTES ACREDITADOS</p>
  <p><span class="label">D</span> = No. DE ESTUDIANTES NO ACREDITADOS</p>
  <p><span class="label">E</span> = % DE ESTUDIANTES NO ACREDITADOS</p>
  <p><span class="label">F</span> = No. DE ESTUDIANTES QUE DESERTARON</p>
  <p><span class="label">G</span> = % DE ESTUDIANTES QUE DESERTARON</p>
  <p><span class="label">H</span> = PROMEDIO DE CALIFICACI&Oacute;N DEL GRUPO (NO INCLUIR DESERTORES)</p>
</div>

<div class="signatures">
  <div class="signature-box">
    <div class="line">DOCENTE</div>
    <div style="margin-top:6px;font-size:9pt;">${escHtml(header.professor)}</div>
  </div>
  <div class="signature-box">
    <div class="line">JEFE DEL &Aacute;REA ACAD&Eacute;MICA</div>
  </div>
</div>

<div class="footer">ITCM-AC-PO-004-03 &mdash; Rev. 1</div>

</body>
</html>`;
  }

  function escHtml(s) {
    if (!s) return '';
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  /* ─── init ─── */
  function init() {
    getEl('addUnitBtn').addEventListener('click', addUnit);
    getEl('addFirstUnitBtn').addEventListener('click', addUnit);
    getEl('saveBtn').addEventListener('click', manualSave);
    getEl('exportPdfBtn').addEventListener('click', exportPDF);
    getEl('clearBtn').addEventListener('click', clearAll);

    headerFields.forEach(f => {
      const el = getEl(f);
      if (el) el.addEventListener('change', autoSave);
    });

    loadSaved();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
