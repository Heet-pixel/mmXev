// ---------------------------------------------------------------
// State
// ---------------------------------------------------------------
let clients = [];
let overviewChart = null;
const WARNING_WINDOW_DAYS = 10; // banner starts showing 10 days before month end

// ---------------------------------------------------------------
// Elements
// ---------------------------------------------------------------
const tableBody = document.getElementById('table-body');
const tableHeadRow = document.getElementById('table-head-row');
const alertBanner = document.getElementById('alert-banner');
const alertCount = document.getElementById('alert-count');
const alertPlural = document.getElementById('alert-plural');
const alertList = document.getElementById('alert-list');

const modal = document.getElementById('client-modal');
const modalTitle = document.getElementById('modal-title');
const clientForm = document.getElementById('client-form');
const clientIdInput = document.getElementById('client-id');
const clientNameInput = document.getElementById('client-name');
const monthStartInput = document.getElementById('month-start');
const monthEndInput = document.getElementById('month-end');
const extraFieldsList = document.getElementById('extra-fields-list');
const deleteClientBtn = document.getElementById('delete-client-btn');

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------
function daysLeft(monthEnd) {
  const end = new Date(monthEnd);
  end.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((end - today) / (1000 * 60 * 60 * 24));
}

function statusFor(client) {
  const left = daysLeft(client.monthEnd);
  if (left < 0) return 'expired';
  if (left <= WARNING_WINDOW_DAYS) return 'soon';
  return 'active';
}

function formatDate(value) {
  const d = new Date(value);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function extraFieldKeys() {
  const keys = new Set();
  clients.forEach((c) => {
    Object.keys(c.extraFields || {}).forEach((k) => keys.add(k));
  });
  return Array.from(keys);
}

// ---------------------------------------------------------------
// Data loading
// ---------------------------------------------------------------
async function loadClients() {
  const res = await fetch('/api/clients');
  if (res.status === 401) {
    window.location.href = '/login';
    return;
  }
  clients = await res.json();
  renderAll();
}

// ---------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------
function renderAll() {
  renderAlertBanner();
  renderStatsAndChart();
  renderTable();
}

function renderAlertBanner() {
  const soonClients = clients
    .filter((c) => statusFor(c) === 'soon')
    .sort((a, b) => daysLeft(a.monthEnd) - daysLeft(b.monthEnd));

  if (soonClients.length === 0) {
    alertBanner.hidden = true;
    return;
  }

  alertBanner.hidden = false;
  alertCount.textContent = soonClients.length;
  alertPlural.textContent = soonClients.length === 1 ? '' : 's';

  alertList.innerHTML = soonClients
    .map((c) => {
      const left = daysLeft(c.monthEnd);
      const dayLabel = left === 0 ? 'ends today' : left === 1 ? '1 day left' : `${left} days left`;
      return `<li>${escapeHtml(c.name)} — ${dayLabel}</li>`;
    })
    .join('');
}

function renderStatsAndChart() {
  const total = clients.length;
  const active = clients.filter((c) => statusFor(c) === 'active').length;
  const soon = clients.filter((c) => statusFor(c) === 'soon').length;
  const expired = clients.filter((c) => statusFor(c) === 'expired').length;

  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-active').textContent = active;
  document.getElementById('stat-soon').textContent = soon;
  document.getElementById('stat-expired').textContent = expired;

  const ctx = document.getElementById('overview-chart');
  const data = {
    labels: ['Active', 'Expiring soon', 'Expired'],
    datasets: [
      {
        data: [active, soon, expired],
        backgroundColor: ['#4ccb94', '#ebb953', '#f2796d'],
        borderColor: '#1f3541',
        borderWidth: 2
      }
    ]
  };

  if (overviewChart) {
    overviewChart.data = data;
    overviewChart.update();
    return;
  }

  overviewChart = new Chart(ctx, {
    type: 'doughnut',
    data,
    options: {
      cutout: '62%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#c4d3d9', boxWidth: 10, font: { size: 11 } }
        }
      }
    }
  });
}

function renderTable() {
  // Rebuild dynamic extra-field columns in the header
  const extraKeys = extraFieldKeys();
  const actionsTh = tableHeadRow.querySelector('.col-actions');
  tableHeadRow.querySelectorAll('.extra-col').forEach((el) => el.remove());
  extraKeys.forEach((key) => {
    const th = document.createElement('th');
    th.className = 'extra-col';
    th.textContent = key;
    tableHeadRow.insertBefore(th, actionsTh);
  });

  if (clients.length === 0) {
    tableBody.innerHTML = `<tr id="empty-row"><td colspan="${5 + extraKeys.length + 1}" class="empty-cell">No clients yet — add your first one to get started.</td></tr>`;
    return;
  }

  tableBody.innerHTML = clients
    .map((c) => {
      const left = daysLeft(c.monthEnd);
      const status = statusFor(c);
      const statusLabel = status === 'active' ? 'Active' : status === 'soon' ? 'Expiring soon' : 'Expired';
      const daysLabel = left < 0 ? `${Math.abs(left)}d overdue` : `${left}d`;

      const extraCells = extraKeys
        .map((key) => `<td>${escapeHtml((c.extraFields && c.extraFields[key]) || '—')}</td>`)
        .join('');

      return `
        <tr data-id="${c._id}">
          <td>${escapeHtml(c.name)}</td>
          <td>${formatDate(c.monthStart)}</td>
          <td>${formatDate(c.monthEnd)}</td>
          <td>${daysLabel}</td>
          <td><span class="status-pill status-${status}">${statusLabel}</span></td>
          ${extraCells}
          <td>
            <div class="row-actions">
              <button class="edit-btn" data-id="${c._id}">Edit</button>
              <button class="delete-btn" data-id="${c._id}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------------------------------------------------------------
// Modal: add / edit client
// ---------------------------------------------------------------
function openModal(client) {
  clientForm.reset();
  extraFieldsList.innerHTML = '';

  // For a new client, let the auto-fill kick in as soon as a start date is
  // picked. For an existing client, its saved end date should not be
  // silently overwritten just because the start date gets nudged.
  endDateTouchedByUser = Boolean(client);

  if (client) {
    modalTitle.textContent = 'Edit client';
    clientIdInput.value = client._id;
    clientNameInput.value = client.name;
    monthStartInput.value = toInputDate(client.monthStart);
    monthEndInput.value = toInputDate(client.monthEnd);
    deleteClientBtn.hidden = false;

    Object.entries(client.extraFields || {}).forEach(([key, value]) => {
      addExtraFieldRow(key, value);
    });
  } else {
    modalTitle.textContent = 'Add client';
    clientIdInput.value = '';
    deleteClientBtn.hidden = true;
  }

  // Always leave one blank row ready for a new detail
  addExtraFieldRow('', '');

  modal.hidden = false;
}

function closeModal() {
  modal.hidden = true;
}

function toInputDate(value) {
  const d = new Date(value);
  return d.toISOString().slice(0, 10);
}

// Suggests an end date 3 months after the given start date, in
// yyyy-mm-dd form (what a <input type="date"> expects).
function addThreeMonths(dateStr) {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + 3);
  return d.toISOString().slice(0, 10);
}

// Tracks whether the person has typed into "Month end" themselves during
// this modal session, so we stop overwriting it once they've customised it.
let endDateTouchedByUser = false;

monthStartInput.addEventListener('change', () => {
  if (!monthStartInput.value) return;
  if (endDateTouchedByUser) return;
  monthEndInput.value = addThreeMonths(monthStartInput.value);
});

monthEndInput.addEventListener('input', () => {
  endDateTouchedByUser = true;
});

function addExtraFieldRow(key = '', value = '') {
  const row = document.createElement('div');
  row.className = 'extra-field-row';
  row.innerHTML = `
    <input type="text" class="extra-key" placeholder="Field name (e.g. Phone)" value="${escapeHtml(key)}" />
    <input type="text" class="extra-value" placeholder="Value" value="${escapeHtml(value)}" />
    <button type="button" class="extra-field-remove" title="Remove field">&times;</button>
  `;
  row.querySelector('.extra-field-remove').addEventListener('click', () => row.remove());
  extraFieldsList.appendChild(row);
}

function collectExtraFields() {
  const result = {};
  extraFieldsList.querySelectorAll('.extra-field-row').forEach((row) => {
    const key = row.querySelector('.extra-key').value.trim();
    const value = row.querySelector('.extra-value').value.trim();
    if (key) result[key] = value;
  });
  return result;
}

// ---------------------------------------------------------------
// Event wiring
// ---------------------------------------------------------------
document.getElementById('add-client-btn').addEventListener('click', () => openModal(null));
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('add-field-btn').addEventListener('click', () => addExtraFieldRow());

modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

tableBody.addEventListener('click', (e) => {
  const editId = e.target.dataset.id && e.target.classList.contains('edit-btn') ? e.target.dataset.id : null;
  const deleteId = e.target.dataset.id && e.target.classList.contains('delete-btn') ? e.target.dataset.id : null;

  if (editId) {
    const client = clients.find((c) => c._id === editId);
    if (client) openModal(client);
  }

  if (deleteId) {
    deleteClient(deleteId);
  }
});

clientForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const payload = {
    name: clientNameInput.value.trim(),
    monthStart: monthStartInput.value,
    monthEnd: monthEndInput.value,
    extraFields: collectExtraFields()
  };

  const id = clientIdInput.value;
  const url = id ? `/api/clients/${id}` : '/api/clients';
  const method = id ? 'PUT' : 'POST';

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    closeModal();
    await loadClients();
  } else {
    const data = await res.json().catch(() => ({}));
    alert(data.error || 'Something went wrong while saving the client.');
  }
});

deleteClientBtn.addEventListener('click', () => {
  const id = clientIdInput.value;
  if (id) {
    closeModal();
    deleteClient(id);
  }
});

async function deleteClient(id) {
  const client = clients.find((c) => c._id === id);
  const name = client ? client.name : 'this client';
  if (!confirm(`Remove ${name} from the ledger? This cannot be undone.`)) return;

  const res = await fetch(`/api/clients/${id}`, { method: 'DELETE' });
  if (res.ok) {
    await loadClients();
  } else {
    alert('Could not delete this client.');
  }
}

document.getElementById('logout-btn').addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = '/login';
});

// ---------------------------------------------------------------
// Export to Excel
// ---------------------------------------------------------------
document.getElementById('export-btn').addEventListener('click', () => {
  const extraKeys = extraFieldKeys();

  const rows = clients.map((c) => {
    const left = daysLeft(c.monthEnd);
    const status = statusFor(c);
    const row = {
      Name: c.name,
      'Month start': formatDate(c.monthStart),
      'Month end': formatDate(c.monthEnd),
      'Days left': left,
      Status: status === 'active' ? 'Active' : status === 'soon' ? 'Expiring soon' : 'Expired'
    };
    extraKeys.forEach((key) => {
      row[key] = (c.extraFields && c.extraFields[key]) || '';
    });
    return row;
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Clients');
  XLSX.writeFile(workbook, `marketxverse-clients-${new Date().toISOString().slice(0, 10)}.xlsx`);
});

// ---------------------------------------------------------------
// Export to PDF (every client, every detail, printed as one table)
// ---------------------------------------------------------------
document.getElementById('export-pdf-btn').addEventListener('click', () => {
  if (clients.length === 0) {
    alert('There are no clients to include in the PDF yet.');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape' });
  const extraKeys = extraFieldKeys();

  doc.setFontSize(16);
  doc.text('MarketMinds × EquiVerse — Client Ledger', 14, 16);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(`Generated ${new Date().toLocaleDateString()} — ${clients.length} client${clients.length === 1 ? '' : 's'}`, 14, 22);

  const head = [['Name', 'Month start', 'Month end', 'Days left', 'Status', ...extraKeys]];

  const body = clients.map((c) => {
    const left = daysLeft(c.monthEnd);
    const status = statusFor(c);
    const statusLabel = status === 'active' ? 'Active' : status === 'soon' ? 'Expiring soon' : 'Expired';
    const row = [
      c.name,
      formatDate(c.monthStart),
      formatDate(c.monthEnd),
      left < 0 ? `${Math.abs(left)}d overdue` : `${left}d`,
      statusLabel
    ];
    extraKeys.forEach((key) => row.push((c.extraFields && c.extraFields[key]) || ''));
    return row;
  });

  doc.autoTable({
    head,
    body,
    startY: 28,
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [31, 53, 65] }
  });

  doc.save(`marketxverse-clients-${new Date().toISOString().slice(0, 10)}.pdf`);
});

// ---------------------------------------------------------------
// Init
// ---------------------------------------------------------------
loadClients();
