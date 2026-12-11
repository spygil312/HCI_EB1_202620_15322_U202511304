/* ==========================================================================
   CONTROLADOR PRINCIPAL - CICLO URBANO
   Orquesta navegación, renderizado por segmento y sincronización en vivo
   ========================================================================== */

import { appState, saveUndoSnapshot, restoreUndoSnapshot } from './data.js';
import {
  generateResidentAIResponse,
  generateMonthlyExecutiveSummary,
  optimizeFieldQueueWithAI
} from './ai-features.js';
import {
  getMaterialIcon,
  escapeHTML,
  updateSystemStatus,
  showToast,
  openConfirmModal
} from './ui-helpers.js';

const mainContainer = document.getElementById('app-main');
const segmentButtons = document.querySelectorAll('.segment-btn');

/* ==========================================================================
   NAVEGACIÓN ENFOCADA ENTRE SEGMENTOS
   ========================================================================== */
function setSegment(segment) {
  appState.currentSegment = segment;
  document.body.setAttribute('data-segment', segment);

  segmentButtons.forEach(btn => {
    const isActive = btn.dataset.target === segment;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });

  // Mostrar chatbot flotante prioritariamente en Residentes (accesible si se requiere)
  const chatWrapper = document.getElementById('resident-ai-wrapper');
  if (chatWrapper) {
    chatWrapper.classList.toggle('hidden', segment !== 'residentes');
  }

  renderCurrentView();
}

function renderCurrentView() {
  if (appState.currentSegment === 'residentes') {
    renderResidentView();
  } else if (appState.currentSegment === 'administracion') {
    renderAdminView();
  } else if (appState.currentSegment === 'traslado') {
    renderFieldView();
  }
}

/* ==========================================================================
   SEGMENTO 1: RESIDENTES
   ========================================================================== */
function renderResidentView() {
  const query = appState.materialSearchQuery.toLowerCase().trim();
  const filteredMaterials = appState.materials.filter(m =>
    !query ||
    m.name.toLowerCase().includes(query) ||
    m.shortDesc.toLowerCase().includes(query) ||
    m.keywords.some(k => k.includes(query))
  );

  const activeMaterial = filteredMaterials.find(m => m.id === appState.selectedMaterialId) || filteredMaterials[0] || null;
  const activeSector = appState.sectors.find(s => s.id === appState.selectedSectorId) || appState.sectors[0];

  mainContainer.innerHTML = `
    <div class="section-header">
      <div>
        <span class="section-kicker">Participación Vecinal</span>
        <h2 class="section-title">Entrega tus residuos sin dudas</h2>
        <p class="section-desc">Verifica qué materiales recibimos, cómo prepararlos y activa el recordatorio de paso por tu cuadra.</p>
      </div>
    </div>

    <div class="grid-2">
      <!-- Módulo 1: Guía con clasificación múltiple y revelación progresiva -->
      <section class="card" aria-labelledby="guide-heading">
        <h3 id="guide-heading" style="margin-top:0;">1. ¿Qué material deseas entregar?</h3>
        <label for="material-search" class="sr-only">Buscar material o residuo</label>
        <input
          type="search"
          id="material-search"
          class="input-control"
          placeholder="Buscar residuo (ej. botella, cartón, licuadora, frasco)..."
          value="${escapeHTML(appState.materialSearchQuery)}"
        />

        <div class="material-grid" style="margin-top:1rem;">
          ${filteredMaterials.map(mat => `
            <button
              type="button"
              class="material-card-btn ${activeMaterial && mat.id === activeMaterial.id ? 'selected' : ''}"
              data-select-material="${mat.id}"
              aria-expanded="${activeMaterial && mat.id === activeMaterial.id ? 'true' : 'false'}"
            >
              <div class="material-icon-circle">${getMaterialIcon(mat.id, 24)}</div>
              <strong>${mat.name}</strong>
              <span style="font-size:0.78rem; color:var(--color-text-muted);">${mat.shortDesc}</span>
            </button>
          `).join('')}
        </div>

        ${activeMaterial ? `
          <article class="disclosure-panel" aria-live="polite">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
              <h4 style="margin:0; font-size:var(--text-lg); color:var(--color-green-dark);">
                Guía de entrega: ${activeMaterial.name}
              </h4>
              <span class="badge badge-green">Aceptado</span>
            </div>

            <div class="two-col-rules">
              <div class="rule-box yes">
                <strong>✓ Sí recibimos:</strong>
                <ul>${activeMaterial.accepted.map(item => `<li>${item}</li>`).join('')}</ul>
              </div>
              <div class="rule-box no">
                <strong>✕ No recibimos:</strong>
                <ul>${activeMaterial.rejected.map(item => `<li>${item}</li>`).join('')}</ul>
              </div>
            </div>

            <p style="margin:0.5rem 0; font-size:var(--text-sm);">
              <strong>Preparación previa:</strong> ${activeMaterial.preparation}
            </p>

            <strong style="font-size:var(--text-sm);">Pasos para entregar:</strong>
            <ol class="steps-list">
              ${activeMaterial.deliverySteps.map(step => `<li>${step}</li>`).join('')}
            </ol>
          </article>
        ` : `<p style="margin-top:1rem; color:var(--color-text-muted);">No encontramos ese término. Prueba con plástico, papel, cartón, vidrio o RAEE.</p>`}
      </section>

      <!-- Módulo 2: Recordatorios por cuadra + Confirmación de entrega -->
      <div class="stack-lg">
        <section class="card-green-tint" aria-labelledby="schedule-heading">
          <h3 id="schedule-heading" style="margin-top:0; color:var(--color-green-dark);">2. Horario y recordatorio en tu cuadra</h3>
          <label for="sector-select" style="display:block; font-weight:700; font-size:var(--text-sm); margin-bottom:0.4rem;">
            Selecciona tu cuadra o sector:
          </label>
          <select id="sector-select" class="select-control">
            ${appState.sectors.map(sec => `
              <option value="${sec.id}" ${sec.id === activeSector.id ? 'selected' : ''}>
                ${sec.street} (${sec.zone})
              </option>
            `).join('')}
          </select>

          <div class="card" style="margin-top:1rem;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
              <div>
                <span style="font-size:var(--text-xs); color:var(--color-text-muted); font-weight:700;">DÍAS DE RECOLECCIÓN</span>
                <p style="margin:0.15rem 0; font-size:var(--text-lg); font-weight:800;">${activeSector.days}</p>
                <p style="margin:0; color:var(--color-green-primary); font-weight:700;">Franja horaria: ${activeSector.timeWindow}</p>
              </div>
              <span class="badge ${activeSector.reminderActive ? 'badge-green' : 'badge-warn'}">
                ${activeSector.reminderActive ? 'Recordatorio Activo' : 'Sin alerta'}
              </span>
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:0.65rem; margin-top:1rem;">
              <button type="button" id="toggle-reminder-btn" class="${activeSector.reminderActive ? 'btn-outline' : 'btn-blue'}">
                ${activeSector.reminderActive ? 'Desactivar recordatorio' : 'Activar recordatorio en mi cuadra'}
              </button>
              <button type="button" id="confirm-pickup-today-btn" class="btn-green">
                Tengo material listo hoy
              </button>
            </div>
          </div>
        </section>

        <!-- Acceso directo al Asistente IA -->
        <section class="card-ai">
          <div style="display:flex; align-items:center; gap:0.6rem; margin-bottom:0.4rem;">
            <span class="ai-badge">IA</span>
            <strong>¿Tienes dudas con algún objeto específico?</strong>
          </div>
          <p style="margin:0 0 0.85rem; font-size:var(--text-sm); color:var(--color-text-secondary);">
            Consulta al asistente inteligente sobre aparatos eléctricos, envases compuestos o puntos de entrega cercanos.
          </p>
          <button type="button" id="open-ai-from-card" class="btn-blue">Consultar al Asistente IA</button>
        </section>
      </div>
    </div>
  `;

  bindResidentEvents();
}

function bindResidentEvents() {
  const searchInput = document.getElementById('material-search');
  if (searchInput) {
    searchInput.addEventListener('input', e => {
      appState.materialSearchQuery = e.target.value;
      renderResidentView();
      const restored = document.getElementById('material-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });
  }

  document.querySelectorAll('[data-select-material]').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.selectedMaterialId = btn.dataset.selectMaterial;
      renderResidentView();
    });
  });

  const sectorSelect = document.getElementById('sector-select');
  if (sectorSelect) {
    sectorSelect.addEventListener('change', e => {
      appState.selectedSectorId = e.target.value;
      renderResidentView();
    });
  }

  const reminderBtn = document.getElementById('toggle-reminder-btn');
  if (reminderBtn) {
    reminderBtn.addEventListener('click', () => {
      const sector = appState.sectors.find(s => s.id === appState.selectedSectorId);
      if (!sector) return;
      sector.reminderActive = !sector.reminderActive;
      updateSystemStatus(`Recordatorio ${sector.reminderActive ? 'activado' : 'pausado'} para ${sector.street}`);
      showToast(
        sector.reminderActive
          ? `Alerta activada: te avisaremos los ${sector.days} (${sector.timeWindow}).`
          : `Recordatorio desactivado para ${sector.street}.`
      );
      renderResidentView();
    });
  }

  const confirmTodayBtn = document.getElementById('confirm-pickup-today-btn');
  if (confirmTodayBtn) {
    confirmTodayBtn.addEventListener('click', () => {
      const sector = appState.sectors.find(s => s.id === appState.selectedSectorId);
      const mat = appState.materials.find(m => m.id === appState.selectedMaterialId) || appState.materials[0];
      saveUndoSnapshot();

      appState.householdsQueue.unshift({
        id: `viv-${Date.now()}`,
        address: `${sector.street.split('(')[0].trim()} #510 (Vecino Web)`,
        zone: sector.zone,
        resident: 'Vecino Registrado',
        declaredMaterial: mat.id,
        declaredLabel: mat.name,
        estimatedKg: 5,
        distanceKm: 0.5,
        priority: 1,
        status: 'pendiente'
      });

      updateSystemStatus('Nueva vivienda agregada a ruta de traslado');
      showToast(`¡Listo! Tu entrega de ${mat.name} fue asignada a la unidad de tu zona.`, {
        undoCallback: () => {
          if (restoreUndoSnapshot()) renderResidentView();
        }
      });
    });
  }

  const openAiCardBtn = document.getElementById('open-ai-from-card');
  if (openAiCardBtn) {
    openAiCardBtn.addEventListener('click', () => toggleChatPanel(true));
  }
}

/* ==========================================================================
   SEGMENTO 2: PERSONAL ADMINISTRATIVO
   ========================================================================== */
function renderAdminView() {
  const aiSummary = generateMonthlyExecutiveSummary(appState);

  const visibleZones = appState.adminZoneFilter === 'TODAS'
    ? appState.zonesInventory
    : appState.zonesInventory.filter(z => z.zone === appState.adminZoneFilter);

  const filteredHistory = appState.pickupHistory.filter(item => {
    const matchZone = appState.adminZoneFilter === 'TODAS' || item.zone === appState.adminZoneFilter;
    const matchStatus = appState.adminStatusFilter === 'TODOS' || item.status === appState.adminStatusFilter;
    return matchZone && matchStatus;
  });

  mainContainer.innerHTML = `
    <div class="section-header">
      <div>
        <span class="section-kicker">Control Operativo Centralizado</span>
        <h2 class="section-title">Panel de Monitoreo y Trazabilidad</h2>
        <p class="section-desc">Consolidado en tiempo real de ingresos por zona, capacidad de puntos vecinales y auditoría de recojos.</p>
      </div>
      <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">
        <button type="button" id="btn-emit-report" class="btn-green">Emitir Reporte Mensual</button>
      </div>
    </div>

    <!-- KPIs Globales -->
    <div class="grid-kpi">
      <div class="kpi-card">
        <div class="kpi-label">Total Recuperado (Mes)</div>
        <div class="kpi-value">${aiSummary.totalKg.toLocaleString('es-PE')} kg</div>
        <div class="kpi-meta">${aiSummary.growthSign} vs. mes anterior</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Zona Líder</div>
        <div class="kpi-value">${aiSummary.topZone.name}</div>
        <div class="kpi-meta">${aiSummary.topZone.kg} kg ingresados</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Puntos Críticos (≥80%)</div>
        <div class="kpi-value">${aiSummary.criticalPoints.length}</div>
        <div class="kpi-meta">De ${appState.collectionPoints.length} puntos vecinales</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Reclamos por Verificar</div>
        <div class="kpi-value">${aiSummary.pendingClaims}</div>
        <div class="kpi-meta">${aiSummary.absencesCount} domicilios ausentes hoy</div>
      </div>
    </div>

    <!-- IA Implementada: Resumen Ejecutivo Mensual (10% Azul) -->
    <section class="card-ai" style="margin-bottom:var(--space-lg);" aria-labelledby="ai-summary-heading">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.65rem;">
        <div style="display:flex; align-items:center; gap:0.6rem;">
          <span class="ai-badge">IA ANALÍTICA</span>
          <h3 id="ai-summary-heading" style="margin:0; font-size:var(--text-lg);">Resumen Ejecutivo Mensual Automatizado</h3>
        </div>
        <button type="button" id="refresh-ai-summary" class="btn-blue">Actualizar análisis IA</button>
      </div>
      <p style="margin:0 0 0.5rem; font-size:var(--text-base);">
        El distrito acumula <strong>${aiSummary.totalKg.toLocaleString('es-PE')} kg</strong> de residuos aprovechables (<strong>${aiSummary.growthSign}</strong>), liderado por <strong>${aiSummary.topZone.name}</strong> y el flujo de <strong>${aiSummary.topMaterial.name} (${aiSummary.topMaterial.kg} kg)</strong>.
      </p>
      <p style="margin:0; font-size:var(--text-sm); color:var(--color-blue-dark); font-weight:600;">
        Recomendación IA: ${aiSummary.recommendation}
      </p>
    </section>

    <div class="grid-2" style="margin-bottom:var(--space-lg);">
      <!-- Tabla centralizada por zona y material -->
      <section class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
          <h3 style="margin:0;">Ingreso exacto por zona (kg)</h3>
          <select id="admin-zone-filter" class="select-control" style="width:auto;" aria-label="Filtrar por zona">
            <option value="TODAS" ${appState.adminZoneFilter === 'TODAS' ? 'selected' : ''}>Todas las zonas</option>
            ${appState.zonesInventory.map(z => `<option value="${z.zone}" ${appState.adminZoneFilter === z.zone ? 'selected' : ''}>${z.zone}</option>`).join('')}
          </select>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Zona</th>
                <th>Plástico</th>
                <th>Papel</th>
                <th>Cartón</th>
                <th>Vidrio</th>
                <th>RAEE</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${visibleZones.map(z => {
                const sum = z.plastico + z.papel + z.carton + z.vidrio + z.raee;
                return `
                  <tr>
                    <td><strong>${z.zone}</strong></td>
                    <td>${z.plastico}</td>
                    <td>${z.papel}</td>
                    <td>${z.carton}</td>
                    <td>${z.vidrio}</td>
                    <td>${z.raee}</td>
                    <td><strong>${sum} kg</strong></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>

      <!-- Monitor de puntos vecinales en un solo lugar -->
      <section class="card">
        <h3 style="margin-top:0;">Estado de Puntos Vecinales</h3>
        <div class="stack-md">
          ${appState.collectionPoints.map(pt => {
            const fillClass = pt.capacityPct >= 80 ? 'critical' : pt.capacityPct >= 65 ? 'high' : '';
            const badgeClass = pt.capacityPct >= 80 ? 'badge-danger' : pt.capacityPct >= 65 ? 'badge-warn' : 'badge-green';
            return `
              <div style="border-bottom:1px solid var(--color-border); padding-bottom:0.65rem;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                  <div>
                    <strong>${pt.name}</strong>
                    <div style="font-size:var(--text-xs); color:var(--color-text-muted);">${pt.zone} • ${pt.lastUpdated}</div>
                  </div>
                  <span class="badge ${badgeClass}">${pt.status} (${pt.capacityPct}%)</span>
                </div>
                <div class="progress-track" role="progressbar" aria-valuenow="${pt.capacityPct}" aria-valuemin="0" aria-valuemax="100">
                  <div class="progress-fill ${fillClass}" style="width:${pt.capacityPct}%;"></div>
                </div>
                ${pt.capacityPct >= 70 ? `
                  <button type="button" class="btn-outline" style="padding:0.35rem 0.75rem; font-size:0.8rem;" data-empty-point="${pt.id}">
                    Registrar vaciado de punto
                  </button>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </div>

    <!-- Historial de recojos y Verificación de Reclamos -->
    <div class="grid-2">
      <section class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
          <h3 style="margin:0;">Historial de Recojos e Incidencias</h3>
          <select id="admin-status-filter" class="select-control" style="width:auto;" aria-label="Filtrar por estado">
            <option value="TODOS" ${appState.adminStatusFilter === 'TODOS' ? 'selected' : ''}>Todos los estados</option>
            <option value="Recojo Exitoso" ${appState.adminStatusFilter === 'Recojo Exitoso' ? 'selected' : ''}>Recojo Exitoso</option>
            <option value="Domicilio Ausente" ${appState.adminStatusFilter === 'Domicilio Ausente' ? 'selected' : ''}>Domicilio Ausente</option>
          </select>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Código / Hora</th>
                <th>Dirección</th>
                <th>Material / Peso</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              ${filteredHistory.map(h => `
                <tr>
                  <td><strong>${h.id}</strong><br><small>${h.date} ${h.time}</small></td>
                  <td>${h.address}<br><small>${h.zone}</small></td>
                  <td>${h.material} (${h.weightKg} kg)</td>
                  <td>
                    <span class="badge ${h.status === 'Recojo Exitoso' ? 'badge-green' : 'badge-warn'}">${h.status}</span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h3 style="margin-top:0;">Auditoría de Reclamos Vecinales</h3>
        <p style="font-size:var(--text-sm); color:var(--color-text-secondary); margin-top:0;">
          Cruza automáticamente cada reclamo con la constancia GPS/horaria registrada por el personal de traslado.
        </p>
        <div class="stack-md">
          ${appState.claims.map(cl => `
            <div class="card" style="background-color:var(--color-bg-subtle);">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                <strong>${cl.id} • ${cl.address}</strong>
                <span class="badge ${cl.verified ? 'badge-green' : 'badge-danger'}">
                  ${cl.verified ? 'Auditado' : 'Pendiente'}
                </span>
              </div>
              <p style="margin:0.35rem 0; font-size:var(--text-sm);">${cl.reason}</p>
              <button type="button" class="btn-blue" style="padding:0.4rem 0.85rem; font-size:0.82rem;" data-verify-claim="${cl.id}">
                Verificar contra bitácora de campo
              </button>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;

  bindAdminEvents(aiSummary);
}

function bindAdminEvents(aiSummary) {
  const zoneFilter = document.getElementById('admin-zone-filter');
  if (zoneFilter) {
    zoneFilter.addEventListener('change', e => {
      appState.adminZoneFilter = e.target.value;
      renderAdminView();
    });
  }

  const statusFilter = document.getElementById('admin-status-filter');
  if (statusFilter) {
    statusFilter.addEventListener('change', e => {
      appState.adminStatusFilter = e.target.value;
      renderAdminView();
    });
  }

  const refreshAi = document.getElementById('refresh-ai-summary');
  if (refreshAi) {
    refreshAi.addEventListener('click', () => {
      showToast('Análisis ejecutivo mensual recalculado con los registros más recientes.');
      renderAdminView();
    });
  }

  const reportBtn = document.getElementById('btn-emit-report');
  if (reportBtn) {
    reportBtn.addEventListener('click', () => {
      openConfirmModal({
        title: 'Reporte Mensual Consolidado - Ciclo Urbano',
        bodyHTML: `
          <p><strong>Periodo:</strong> Diciembre 2026</p>
          <ul>
            <li><strong>Total recuperado:</strong> ${aiSummary.totalKg.toLocaleString('es-PE')} kg (${aiSummary.growthSign})</li>
            <li><strong>Zona con mayor aporte:</strong> ${aiSummary.topZone.name} (${aiSummary.topZone.kg} kg)</li>
            <li><strong>Material predominante:</strong> ${aiSummary.topMaterial.name} (${aiSummary.topMaterial.kg} kg)</li>
            <li><strong>Incidencias de ausencia registradas:</strong> ${aiSummary.absencesCount}</li>
          </ul>
          <p style="background:var(--color-green-soft); padding:0.75rem; border-radius:8px; font-size:0.9rem;">
            <strong>Dictamen operativo:</strong> ${aiSummary.recommendation}
          </p>
        `,
        confirmLabel: 'Descargar / Imprimir',
        onConfirm: () => {
          showToast('Reporte mensual emitido y listo para archivo municipal.');
        }
      });
    });
  }

  document.querySelectorAll('[data-empty-point]').forEach(btn => {
    btn.addEventListener('click', () => {
      const point = appState.collectionPoints.find(p => p.id === btn.dataset.emptyPoint);
      if (!point) return;
      saveUndoSnapshot();
      point.capacityPct = 10;
      point.status = 'Operativo';
      point.lastUpdated = 'Vaciado recién registrado';
      updateSystemStatus(`Punto vaciado: ${point.name}`);
      showToast(`Vaciado registrado en ${point.name}.`, {
        undoCallback: () => {
          if (restoreUndoSnapshot()) renderAdminView();
        }
      });
      renderAdminView();
    });
  });

  document.querySelectorAll('[data-verify-claim]').forEach(btn => {
    btn.addEventListener('click', () => {
      const claim = appState.claims.find(c => c.id === btn.dataset.verifyClaim);
      if (!claim) return;

      const matchingLog = appState.pickupHistory.find(
        h => h.address.toLowerCase().includes(claim.address.toLowerCase().split(' ')[1]) && h.date === claim.date
      );

      claim.verified = true;
      openConfirmModal({
        title: `Resultado de Auditoría: ${claim.id}`,
        bodyHTML: matchingLog
          ? `<p><strong>Constancia encontrada en sistema:</strong></p>
             <div style="background:var(--color-green-soft); padding:0.85rem; border-radius:8px;">
               <p style="margin:0;"><strong>Estado registrado:</strong> ${matchingLog.status}</p>
               <p style="margin:0.25rem 0;"><strong>Hora exacta:</strong> ${matchingLog.time} (${matchingLog.date})</p>
               <p style="margin:0;"><strong>Unidad:</strong> ${matchingLog.operator}</p>
             </div>
             <p style="margin-top:0.75rem; font-size:0.9rem;">La unidad sí acudió al domicilio dentro de la ventana horaria y dejó constancia operativa.</p>`
          : `<p>No se halló registro previo en esa dirección para el ${claim.date}. Se recomienda programar reprogramación prioritaria en la siguiente ruta.</p>`
      });
      renderAdminView();
    });
  });
}

/* ==========================================================================
   SEGMENTO 3: PERSONAL DE TRASLADO (Ergonomía táctil y velocidad en campo)
   ========================================================================== */
function renderFieldView() {
  const pendingList = appState.householdsQueue.filter(h => h.status === 'pendiente');
  const currentStop = pendingList[0] || null;
  const aiRouteInfo = optimizeFieldQueueWithAI(appState.householdsQueue);

  mainContainer.innerHTML = `
    <div class="section-header">
      <div>
        <span class="section-kicker">Operación en Calle • Unidad #04</span>
        <h2 class="section-title">Ruta de Recolección Inteligente</h2>
        <p class="section-desc">Solo viviendas confirmadas hoy. Registra el material y peso en dos toques.</p>
      </div>
      <div class="badge badge-green" style="font-size:var(--text-sm); padding:0.45rem 0.9rem;">
        Pendientes hoy: ${pendingList.length} viviendas
      </div>
    </div>

    <!-- Motor IA de Asignación y Ruteo Inteligente (10% Azul) -->
    <section class="card-ai" style="margin-bottom:var(--space-lg);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
        <div>
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <span class="ai-badge">IA RUTEO</span>
            <strong>Asignación Inteligente de Viviendas</strong>
          </div>
          <p style="margin:0.35rem 0 0; font-size:var(--text-sm);">
            ${aiRouteInfo.rationale} <strong>Ahorro estimado: ${aiRouteInfo.savedMinutes} min.</strong>
          </p>
        </div>
        <button type="button" id="btn-ai-reoptimize" class="btn-tactile btn-blue" style="min-height:56px; font-size:1rem;">
          ${appState.aiRouteOptimized ? 'Ruta Optimizada ✓' : 'Optimizar Orden con IA'}
        </button>
      </div>
    </section>

    ${currentStop ? `
      <!-- Siguiente Destino Inmediato en Primer Plano -->
      <section class="next-stop-hero" aria-labelledby="next-stop-title">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.5rem;">
          <div>
            <span class="badge badge-green">SIGUIENTE DESTINO INMEDIATO (${currentStop.distanceKm} km)</span>
            <h3 id="next-stop-title" style="margin:0.4rem 0 0.2rem; font-size:var(--text-xl);">${currentStop.address}</h3>
            <p style="margin:0; font-size:var(--text-base); color:var(--color-text-secondary);">
              <strong>${currentStop.zone}</strong> • Vecino: ${currentStop.resident} • Declarado: <strong>${currentStop.declaredLabel} (~${currentStop.estimatedKg} kg)</strong>
            </p>
          </div>
          <button type="button" id="btn-skip-stop" class="btn-outline" style="min-height:48px;">
            Saltar destino
          </button>
        </div>

        <hr style="border:none; border-top:1px solid var(--color-border); margin:1rem 0;" />

        <!-- Toque 1: Selección rápida de material con iconos grandes -->
        <div>
          <strong style="font-size:var(--text-base);">1. Toca el material recibido:</strong>
          <div class="tactile-material-grid">
            ${appState.materials.map(mat => `
              <button
                type="button"
                class="tactile-tile ${appState.selectedFieldMaterial === mat.id ? 'active' : ''}"
                data-field-mat="${mat.id}"
              >
                ${getMaterialIcon(mat.id, 30)}
                <span>${mat.name}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Toque 2: Peso aproximado con botones táctiles grandes -->
        <div style="margin-top:1rem;">
          <strong style="font-size:var(--text-base);">2. Peso aproximado (kg):</strong>
          <div class="weight-controls">
            <button type="button" class="btn-tactile btn-outline" data-weight-delta="-1" aria-label="Restar 1 kilo">-1 kg</button>
            <input
              type="number"
              id="field-weight-input"
              class="weight-input-xl"
              min="1"
              max="500"
              value="${appState.fieldWeightKg}"
              aria-label="Peso en kilogramos"
            />
            <button type="button" class="btn-tactile btn-outline" data-weight-delta="1">+1 kg</button>
            <button type="button" class="btn-tactile btn-outline" data-weight-delta="5">+5 kg</button>
          </div>
        </div>

        <!-- Acciones principales de campo -->
        <div class="field-actions-row">
          <button type="button" id="btn-complete-pickup" class="btn-tactile btn-green">
            ✓ Registrar Recojo y Siguiente
          </button>
          <button type="button" id="btn-mark-absent" class="btn-tactile btn-danger-outline">
            Domicilio Ausente
          </button>
        </div>
      </section>
    ` : `
      <section class="card-green-tint" style="text-align:center; padding:2.5rem 1rem;">
        <h3 style="margin-top:0; font-size:var(--text-xl); color:var(--color-green-dark);">¡Ruta completada al 100%!</h3>
        <p style="font-size:var(--text-base);">Todas las viviendas confirmadas de hoy fueron visitadas y sincronizadas con Administración.</p>
        <button type="button" id="btn-reset-demo-route" class="btn-blue" style="min-height:56px;">
          Recargar viviendas de prueba
        </button>
      </section>
    `}

    <!-- Cola resumida de próximos destinos -->
    ${pendingList.length > 1 ? `
      <section class="card" style="margin-top:var(--space-lg);">
        <h3 style="margin-top:0;">Siguientes viviendas en cola (${pendingList.length - 1})</h3>
        <div class="stack-md">
          ${pendingList.slice(1).map((stop, idx) => `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; padding:0.65rem; background:var(--color-bg-subtle); border-radius:8px;">
              <div>
                <strong>#${idx + 2} • ${stop.address}</strong>
                <div style="font-size:var(--text-sm); color:var(--color-text-secondary);">
                  ${stop.zone} • ${stop.declaredLabel} (~${stop.estimatedKg} kg)
                </div>
              </div>
              <span class="badge badge-green">${stop.distanceKm} km</span>
            </div>
          `).join('')}
        </div>
      </section>
    ` : ''}
  `;

  bindFieldEvents(currentStop);
}

function bindFieldEvents(currentStop) {
  const reoptimizeBtn = document.getElementById('btn-ai-reoptimize');
  if (reoptimizeBtn) {
    reoptimizeBtn.addEventListener('click', () => {
      saveUndoSnapshot();
      const result = optimizeFieldQueueWithAI(appState.householdsQueue);
      appState.householdsQueue = result.sortedQueue;
      appState.aiRouteOptimized = true;
      const next = appState.householdsQueue.find(h => h.status === 'pendiente');
      if (next) {
        appState.selectedFieldMaterial = next.declaredMaterial;
        appState.fieldWeightKg = next.estimatedKg;
      }
      updateSystemStatus('Ruta reordenada por IA');
      showToast(`Ruta optimizada: ahorro estimado de ${result.savedMinutes} min.`, {
        undoCallback: () => {
          if (restoreUndoSnapshot()) renderFieldView();
        }
      });
      renderFieldView();
    });
  }

  document.querySelectorAll('[data-field-mat]').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.selectedFieldMaterial = btn.dataset.fieldMat;
      renderFieldView();
    });
  });

  document.querySelectorAll('[data-weight-delta]').forEach(btn => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.dataset.weightDelta);
      appState.fieldWeightKg = Math.max(1, appState.fieldWeightKg + delta);
      renderFieldView();
    });
  });

  const weightInput = document.getElementById('field-weight-input');
  if (weightInput) {
    weightInput.addEventListener('change', e => {
      const val = Number(e.target.value);
      appState.fieldWeightKg = Number.isFinite(val) && val >= 1 ? Math.round(val) : 1;
      renderFieldView();
    });
  }

  // Registro automatizado con actualización inmediata en Administración
  const completeBtn = document.getElementById('btn-complete-pickup');
  if (completeBtn && currentStop) {
    completeBtn.addEventListener('click', () => {
      const weight = Number(appState.fieldWeightKg);
      if (!Number.isFinite(weight) || weight <= 0) {
        showToast('Error: El peso debe ser mayor a 0 kg.');
        return;
      }

      saveUndoSnapshot();
      const matObj = appState.materials.find(m => m.id === appState.selectedFieldMaterial) || appState.materials[0];

      // 1. Marcar vivienda como completada
      currentStop.status = 'completado';

      // 2. Sumar peso exacto a la zona correspondiente en Administración
      const zoneRow = appState.zonesInventory.find(z => z.zone === currentStop.zone);
      if (zoneRow && typeof zoneRow[matObj.id] === 'number') {
        zoneRow[matObj.id] += weight;
      }

      // 3. Registrar en historial cronológico
      const nowTime = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
      appState.pickupHistory.unshift({
        id: `REC-${Math.floor(905 + Math.random() * 90)}`,
        date: '2026-12-11',
        time: nowTime,
        address: currentStop.address,
        zone: currentStop.zone,
        material: matObj.name,
        weightKg: weight,
        status: 'Recojo Exitoso',
        operator: 'Unidad #04 (L. Rojas)'
      });

      // Preparar valores sugeridos de la siguiente vivienda
      const nextStop = appState.householdsQueue.find(h => h.status === 'pendiente');
      if (nextStop) {
        appState.selectedFieldMaterial = nextStop.declaredMaterial;
        appState.fieldWeightKg = nextStop.estimatedKg;
      }

      updateSystemStatus(`+${weight} kg de ${matObj.name} sincronizados`);
      showToast(`Recojo guardado: ${weight} kg de ${matObj.name} en ${currentStop.address}.`, {
        undoCallback: () => {
          if (restoreUndoSnapshot()) renderFieldView();
        }
      });
      renderFieldView();
    });
  }

  // Constancia de Domicilio Ausente con confirmación (Prevención de errores)
  const absentBtn = document.getElementById('btn-mark-absent');
  if (absentBtn && currentStop) {
    absentBtn.addEventListener('click', () => {
      openConfirmModal({
        title: 'Confirmar Domicilio Ausente',
        bodyHTML: `
          <p>Se dejará constancia horaria de que no hubo respuesta en:</p>
          <p><strong>${currentStop.address}</strong> (${currentStop.zone})</p>
          <p style="font-size:0.9rem; color:var(--color-text-muted);">Esta constancia respalda la ruta ante posibles reclamos vecinales.</p>
        `,
        confirmLabel: 'Registrar Ausencia y Avanzar',
        isDanger: true,
        onConfirm: () => {
          saveUndoSnapshot();
          currentStop.status = 'ausente';
          const nowTime = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

          appState.pickupHistory.unshift({
            id: `REC-${Math.floor(905 + Math.random() * 90)}`,
            date: '2026-12-11',
            time: nowTime,
            address: currentStop.address,
            zone: currentStop.zone,
            material: 'Sin entrega',
            weightKg: 0,
            status: 'Domicilio Ausente',
            operator: 'Unidad #04 (L. Rojas)'
          });

          const nextStop = appState.householdsQueue.find(h => h.status === 'pendiente');
          if (nextStop) {
            appState.selectedFieldMaterial = nextStop.declaredMaterial;
            appState.fieldWeightKg = nextStop.estimatedKg;
          }

          updateSystemStatus(`Constancia registrada (${nowTime})`);
          showToast(`Constancia de ausencia guardada (${nowTime}). Avanzando al siguiente destino.`, {
            undoCallback: () => {
              if (restoreUndoSnapshot()) renderFieldView();
            }
          });
          renderFieldView();
        }
      });
    });
  }

  // Control del usuario: Saltar destino manualmente
  const skipBtn = document.getElementById('btn-skip-stop');
  if (skipBtn && currentStop) {
    skipBtn.addEventListener('click', () => {
      const idx = appState.householdsQueue.findIndex(h => h.id === currentStop.id);
      if (idx > -1) {
        const [moved] = appState.householdsQueue.splice(idx, 1);
        appState.householdsQueue.push(moved);
        showToast(`Destino pospuesto al final de la ruta.`);
        renderFieldView();
      }
    });
  }

  const resetBtn = document.getElementById('btn-reset-demo-route');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      appState.householdsQueue.forEach(h => { h.status = 'pendiente'; });
      renderFieldView();
    });
  }
}

/* ==========================================================================
   CHATBOT IA FLOTANTE (SEGMENTO 1: RESIDENTES)
   ========================================================================== */
function toggleChatPanel(forceOpen = null) {
  const panel = document.getElementById('ai-chat-panel');
  const toggleBtn = document.getElementById('ai-chat-toggle');
  if (!panel || !toggleBtn) return;

  const willOpen = forceOpen !== null ? forceOpen : panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !willOpen);
  toggleBtn.setAttribute('aria-expanded', String(willOpen));

  if (willOpen) {
    const input = document.getElementById('ai-chat-input');
    if (input) input.focus();
  }
}

function appendChatMessage(htmlContent, sender = 'bot') {
  const container = document.getElementById('ai-chat-messages');
  if (!container) return;
  const msg = document.createElement('div');
  msg.className = `chat-msg ${sender}`;
  msg.innerHTML = htmlContent;
  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
}

function handleResidentChatSubmit(text) {
  const cleanText = text.trim();
  if (!cleanText) return;

  appendChatMessage(escapeHTML(cleanText), 'user');
  const reply = generateResidentAIResponse(cleanText, appState);

  // Sincronizar selección visual si el chatbot identificó un material
  const matchedMat = appState.materials.find(m => m.keywords.some(k => cleanText.toLowerCase().includes(k)));
  if (matchedMat && appState.currentSegment === 'residentes') {
    appState.selectedMaterialId = matchedMat.id;
    renderResidentView();
  }

  setTimeout(() => appendChatMessage(reply, 'bot'), 220);
}

function initChatbot() {
  const toggleBtn = document.getElementById('ai-chat-toggle');
  const closeBtn = document.getElementById('ai-chat-close');
  const form = document.getElementById('ai-chat-form');
  const input = document.getElementById('ai-chat-input');

  appendChatMessage(
    '¡Hola! Soy el asistente de <strong>Ciclo Urbano</strong>. Pregúntame qué residuos aceptamos, cómo prepararlos o a qué hora pasamos por tu cuadra.',
    'bot'
  );

  if (toggleBtn) toggleBtn.addEventListener('click', () => toggleChatPanel());
  if (closeBtn) closeBtn.addEventListener('click', () => toggleChatPanel(false));

  document.querySelectorAll('#ai-quick-prompts .chip-btn').forEach(chip => {
    chip.addEventListener('click', () => {
      handleResidentChatSubmit(chip.dataset.prompt);
    });
  });

  if (form && input) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      handleResidentChatSubmit(input.value);
      input.value = '';
    });
  }
}

/* ==========================================================================
   INICIALIZACIÓN DE LA APLICACIÓN
   ========================================================================== */
segmentButtons.forEach(btn => {
  btn.addEventListener('click', () => setSegment(btn.dataset.target));
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const backdrop = document.getElementById('app-modal-backdrop');
    if (backdrop && !backdrop.classList.contains('hidden')) {
      backdrop.classList.add('hidden');
    }
    toggleChatPanel(false);
  }
});

initChatbot();
renderCurrentView();
