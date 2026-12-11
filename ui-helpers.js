/* ==========================================================================
   UTILIDADES UI, ICONOGRAFÍA SVG Y PREVENCIÓN DE ERRORES
   ========================================================================== */

/**
 * Iconos SVG limpios y reconocibles (Correspondencia con el mundo real)
 */
export function getMaterialIcon(id, size = 24) {
  const icons = {
    plastico: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2h4"/><path d="M12 2v3"/><path d="M8 7h8l1 4v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9l1-4z"/><path d="M7 14h10"/></svg>`,
    papel: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    carton: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>`,
    vidrio: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2h6"/><path d="M10 2v4l-2 3v11a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9l-2-3V2"/></svg>`,
    raee: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/></svg>`
  };
  return icons[id] || icons.plastico;
}

/**
 * Escapa texto para evitar inyección HTML
 */
export function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Actualiza el indicador global de estado del sistema
 */
export function updateSystemStatus(text) {
  const el = document.getElementById('global-status-text');
  if (el) el.textContent = text;
}

/**
 * Notificación temporal con opción de "Deshacer" (Prevención de errores)
 */
export function showToast(message, { undoCallback = null, duration = 6000 } = {}) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';

  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;
  toast.appendChild(msgSpan);

  if (typeof undoCallback === 'function') {
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'toast-undo-btn';
    undoBtn.textContent = 'Deshacer';
    undoBtn.addEventListener('click', () => {
      undoCallback();
      toast.remove();
    });
    toast.appendChild(undoBtn);
  }

  container.appendChild(toast);
  setTimeout(() => {
    if (toast.parentNode) toast.remove();
  }, duration);
}

/**
 * Modal de confirmación antes de acciones críticas
 */
export function openConfirmModal({ title, bodyHTML, confirmLabel = 'Confirmar', isDanger = false, onConfirm = null }) {
  const backdrop = document.getElementById('app-modal-backdrop');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const footerEl = document.getElementById('modal-footer');
  const closeBtn = document.getElementById('modal-close-btn');

  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHTML;
  footerEl.innerHTML = '';

  const close = () => backdrop.classList.add('hidden');
  closeBtn.onclick = close;

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn-outline';
  cancelBtn.textContent = onConfirm ? 'Cancelar' : 'Cerrar';
  cancelBtn.onclick = close;
  footerEl.appendChild(cancelBtn);

  if (typeof onConfirm === 'function') {
    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = isDanger ? 'btn-danger-outline' : 'btn-blue';
    confirmBtn.textContent = confirmLabel;
    confirmBtn.onclick = () => {
      close();
      onConfirm();
    };
    footerEl.appendChild(confirmBtn);
  }

  backdrop.classList.remove('hidden');
}
