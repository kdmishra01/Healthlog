/* ========================================
   Personal Health & Lab Report Logger
   Application JavaScript
   ======================================== */

// ── State Management ──
const STORAGE_KEYS = {
  HEALTH_DATA: 'healthLogger_data',
  REPORTS: 'healthLogger_reports',
  PROFILE: 'healthLogger_profile',
  THEME: 'healthLogger_theme',
  SESSION: 'healthLogger_session',
  REMINDERS: 'healthLogger_reminders',
};

// ── Auth Check ──
(function checkAuth() {
  const session = localStorage.getItem(STORAGE_KEYS.SESSION);
  if (!session) {
    window.location.href = 'login.html';
  }
})();

function loadData(key) {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function loadProfile() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.PROFILE);
    return data ? JSON.parse(data) : { name: '', age: '', bloodGroup: '' };
  } catch {
    return { name: '', age: '', bloodGroup: '' };
  }
}

// ── Toast Notifications ──
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || '✅'}</span>
    <span>${message}</span>
  `;

  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ── Navigation ──
function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const sections = document.querySelectorAll('.section');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const target = item.dataset.section;

      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');

      sections.forEach(s => s.classList.remove('active'));
      document.getElementById(target).classList.add('active');

      updatePageHeader(target);

      // Close mobile sidebar
      document.querySelector('.sidebar').classList.remove('open');
      document.querySelector('.sidebar-overlay').classList.remove('open');
    });
  });

  // Mobile menu
  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    document.querySelector('.sidebar').classList.toggle('open');
    document.querySelector('.sidebar-overlay').classList.toggle('open');
  });

  document.querySelector('.sidebar-overlay').addEventListener('click', () => {
    document.querySelector('.sidebar').classList.remove('open');
    document.querySelector('.sidebar-overlay').classList.remove('open');
  });
}

function updatePageHeader(sectionId) {
  const headers = {
    dashboard: { title: 'Dashboard', subtitle: 'Overview of your health journey' },
    logEntry: { title: 'Log Entry', subtitle: 'Add new health metrics' },
    reports: { title: 'Lab Reports', subtitle: 'Manage your medical documents' },
    reminders: { title: 'Reminders', subtitle: 'Set health reminders & notifications' },
    settings: { title: 'Settings', subtitle: 'Manage your profile' },
  };

  const header = headers[sectionId] || headers.dashboard;
  document.getElementById('pageTitle').textContent = header.title;
  document.getElementById('pageSubtitle').textContent = header.subtitle;
}

// ── Category Selection ──
let selectedCategory = 'sleep';

function initCategories() {
  const chips = document.querySelectorAll('.category-chip');
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      chips.forEach(c => c.classList.remove('selected'));
      chip.classList.add('selected');
      selectedCategory = chip.dataset.category;
      updateUnitPlaceholder();
    });
  });
}

function updateUnitPlaceholder() {
  const unitDefaults = {
    sleep: 'hours',
    vitamin: 'mg',
    bp: 'mmHg (e.g. 120/80)',
    weight: 'kg',
    water: 'glasses',
    custom: 'unit',
  };
  document.getElementById('entryUnit').placeholder = unitDefaults[selectedCategory] || 'unit';
}

// ── Health Data CRUD ──
function addHealthEntry() {
  const value = document.getElementById('entryValue').value.trim();
  const unit = document.getElementById('entryUnit').value.trim();
  const date = document.getElementById('entryDate').value;
  const notes = document.getElementById('entryNotes').value.trim();

  if (!value) {
    showToast('Please enter a value', 'error');
    return;
  }

  const entry = {
    id: Date.now(),
    category: selectedCategory,
    value,
    unit: unit || getDefaultUnit(selectedCategory),
    date: date || new Date().toISOString().split('T')[0],
    notes,
    createdAt: new Date().toISOString(),
  };

  const data = loadData(STORAGE_KEYS.HEALTH_DATA);
  data.unshift(entry);
  saveData(STORAGE_KEYS.HEALTH_DATA, data);

  // Reset form
  document.getElementById('entryValue').value = '';
  document.getElementById('entryUnit').value = '';
  document.getElementById('entryNotes').value = '';

  showToast('Health entry added successfully!');
  renderHealthTable();
  updateDashboard();
}

function getDefaultUnit(category) {
  const units = {
    sleep: 'hours',
    vitamin: 'mg',
    bp: 'mmHg',
    weight: 'kg',
    water: 'glasses',
    custom: '',
  };
  return units[category] || '';
}

function deleteHealthEntry(id) {
  let data = loadData(STORAGE_KEYS.HEALTH_DATA);
  data = data.filter(entry => entry.id !== id);
  saveData(STORAGE_KEYS.HEALTH_DATA, data);
  showToast('Entry deleted', 'info');
  applyFilters();
  updateDashboard();
}

function getCategoryLabel(cat) {
  const labels = {
    sleep: '😴 Sleep',
    vitamin: '💊 Vitamins',
    bp: '❤️ Blood Pressure',
    weight: '⚖️ Weight',
    water: '💧 Water',
    custom: '📋 Custom',
  };
  return labels[cat] || cat;
}

function getCategoryBadgeClass(cat) {
  const classes = {
    sleep: 'badge-sleep',
    vitamin: 'badge-vitamin',
    bp: 'badge-bp',
    weight: 'badge-weight',
    water: 'badge-water',
    custom: 'badge-custom',
  };
  return classes[cat] || 'badge-custom';
}

function renderHealthTable(filteredData) {
  const data = filteredData || loadData(STORAGE_KEYS.HEALTH_DATA);
  const allData = loadData(STORAGE_KEYS.HEALTH_DATA);
  const tbody = document.getElementById('healthTableBody');
  const countEl = document.getElementById('entryCount');

  // Update entry count
  if (countEl) {
    if (filteredData && filteredData.length !== allData.length) {
      countEl.textContent = `${data.length} of ${allData.length}`;
    } else {
      countEl.textContent = allData.length > 0 ? `${allData.length} entries` : '';
    }
  }

  if (data.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5">
          <div class="empty-state">
            <span class="empty-icon">${filteredData ? '🔍' : '📊'}</span>
            <p>${filteredData ? 'No entries match your filters.' : 'No health entries yet. Start logging your metrics!'}</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = data.map(entry => `
    <tr>
      <td><span class="category-badge ${getCategoryBadgeClass(entry.category)}">${getCategoryLabel(entry.category)}</span></td>
      <td>${formatValueWithAlert(entry)}</td>
      <td>${formatDate(entry.date)}</td>
      <td>${entry.notes || '—'}</td>
      <td>
        <div class="action-btns">
          <button class="edit-btn" onclick="openEditModal(${entry.id})" title="Edit">✏️</button>
          <button class="delete-btn" onclick="deleteHealthEntry(${entry.id})" title="Delete">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// Highlight important values (e.g. high BP)
function formatValueWithAlert(entry) {
  const val = entry.value;
  const unit = entry.unit;
  let isAlert = false;

  // High BP check: systolic >= 140 or diastolic >= 90
  if (entry.category === 'bp') {
    const parts = val.split('/');
    if (parts.length === 2) {
      const systolic = parseInt(parts[0]);
      const diastolic = parseInt(parts[1]);
      if (systolic >= 140 || diastolic >= 90) isAlert = true;
    } else {
      const num = parseFloat(val);
      if (num >= 140) isAlert = true;
    }
  }

  if (isAlert) {
    return `<span class="value-alert"><strong>${val}</strong> ${unit}</span>`;
  }
  return `<strong>${val}</strong> ${unit}`;
}

// ── Search & Filter ──
function applyFilters() {
  const searchTerm = document.getElementById('searchInput').value.trim().toLowerCase();
  const category = document.getElementById('filterCategory').value;
  const dateFrom = document.getElementById('filterDateFrom').value;
  const dateTo = document.getElementById('filterDateTo').value;

  let data = loadData(STORAGE_KEYS.HEALTH_DATA);

  // Filter by category
  if (category) {
    data = data.filter(e => e.category === category);
  }

  // Filter by search text (value or notes)
  if (searchTerm) {
    data = data.filter(e =>
      e.value.toLowerCase().includes(searchTerm) ||
      (e.notes && e.notes.toLowerCase().includes(searchTerm)) ||
      e.unit.toLowerCase().includes(searchTerm)
    );
  }

  // Filter by date range
  if (dateFrom) {
    data = data.filter(e => e.date >= dateFrom);
  }
  if (dateTo) {
    data = data.filter(e => e.date <= dateTo);
  }

  renderHealthTable(data);
}

function clearFilters() {
  document.getElementById('searchInput').value = '';
  document.getElementById('filterCategory').value = '';
  document.getElementById('filterDateFrom').value = '';
  document.getElementById('filterDateTo').value = '';
  renderHealthTable();
  showToast('Filters cleared', 'info');
}

// ── Edit Entry ──
function openEditModal(id) {
  const data = loadData(STORAGE_KEYS.HEALTH_DATA);
  const entry = data.find(e => e.id === id);
  if (!entry) return;

  document.getElementById('editEntryId').value = id;
  document.getElementById('editCategory').value = entry.category;
  document.getElementById('editValue').value = entry.value;
  document.getElementById('editUnit').value = entry.unit;
  document.getElementById('editDate').value = entry.date;
  document.getElementById('editNotes').value = entry.notes || '';

  document.getElementById('editModal').classList.add('open');
}

function closeEditModal() {
  document.getElementById('editModal').classList.remove('open');
}

function saveEditEntry() {
  const id = parseInt(document.getElementById('editEntryId').value);
  const data = loadData(STORAGE_KEYS.HEALTH_DATA);
  const index = data.findIndex(e => e.id === id);
  if (index === -1) return;

  data[index].category = document.getElementById('editCategory').value;
  data[index].value = document.getElementById('editValue').value.trim();
  data[index].unit = document.getElementById('editUnit').value.trim();
  data[index].date = document.getElementById('editDate').value;
  data[index].notes = document.getElementById('editNotes').value.trim();

  saveData(STORAGE_KEYS.HEALTH_DATA, data);
  closeEditModal();
  showToast('Entry updated successfully!');
  applyFilters(); // Re-render with any active filters
  updateDashboard();
}

// ── File Upload / Reports ──
function initDropzone() {
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('reportFileInput');

  ['dragenter', 'dragover'].forEach(evt => {
    dropzone.addEventListener(evt, e => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    dropzone.addEventListener(evt, e => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
    });
  });

  dropzone.addEventListener('drop', e => {
    const files = e.dataTransfer.files;
    if (files.length) handleFileUpload(files[0]);
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files.length) {
      handleFileUpload(fileInput.files[0]);
      fileInput.value = '';
    }
  });
}

function handleFileUpload(file) {
  const report = {
    id: Date.now(),
    name: file.name,
    size: file.size,
    type: file.type,
    uploadedAt: new Date().toISOString(),
    dataUrl: null,
  };

  // Store image data URL for preview
  if (file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = function(e) {
      report.dataUrl = e.target.result;
      const reports = loadData(STORAGE_KEYS.REPORTS);
      reports.unshift(report);
      saveData(STORAGE_KEYS.REPORTS, reports);
      showToast(`"${file.name}" uploaded with preview!`);
      renderReportsList();
      updateDashboard();
    };
    reader.readAsDataURL(file);
  } else {
    const reports = loadData(STORAGE_KEYS.REPORTS);
    reports.unshift(report);
    saveData(STORAGE_KEYS.REPORTS, reports);
    showToast(`"${file.name}" uploaded successfully!`);
    renderReportsList();
    updateDashboard();
  }
}

function deleteReport(id) {
  let reports = loadData(STORAGE_KEYS.REPORTS);
  reports = reports.filter(r => r.id !== id);
  saveData(STORAGE_KEYS.REPORTS, reports);
  showToast('Report deleted', 'info');
  renderReportsList();
  updateDashboard();
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function getFileIcon(type) {
  if (type.includes('pdf')) return '📄';
  if (type.includes('image')) return '🖼️';
  if (type.includes('word') || type.includes('document')) return '📝';
  if (type.includes('spreadsheet') || type.includes('excel')) return '📊';
  return '📎';
}

function renderReportsList() {
  const reports = loadData(STORAGE_KEYS.REPORTS);
  const list = document.getElementById('reportsList');

  if (reports.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">📂</span>
        <p>No reports uploaded yet. Drag & drop or click to upload.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = reports.map(report => {
    const isImage = report.type && report.type.startsWith('image/');
    const hasPreview = isImage && report.dataUrl;
    return `
    <li class="file-item">
      ${hasPreview
        ? `<img class="file-thumb" src="${report.dataUrl}" alt="${report.name}" onclick="openImagePreview('${report.dataUrl.replace(/'/g, "\\'")}')">` 
        : `<span class="file-icon">${getFileIcon(report.type)}</span>`
      }
      <div class="file-info">
        <div class="file-name">${report.name}</div>
        <div class="file-meta">${formatFileSize(report.size)} • ${formatDate(report.uploadedAt)}</div>
      </div>
      ${hasPreview ? `<button class="preview-btn" onclick="openImagePreview('${report.dataUrl.replace(/'/g, "\\\'")}')" title="Preview">👁️</button>` : ''}
      <button class="delete-btn" onclick="deleteReport(${report.id})" title="Delete">🗑️</button>
    </li>
  `;
  }).join('');
}

// ── Dashboard ──
function updateDashboard() {
  const healthData = loadData(STORAGE_KEYS.HEALTH_DATA);
  const reports = loadData(STORAGE_KEYS.REPORTS);

  // Stats
  document.getElementById('totalEntries').textContent = healthData.length;
  document.getElementById('totalReports').textContent = reports.length;

  // Recent entry
  if (healthData.length > 0) {
    const latest = healthData[0];
    document.getElementById('recentMetric').textContent = `${latest.value} ${latest.unit}`;
    document.getElementById('recentMetricLabel').textContent = `Latest: ${getCategoryLabel(latest.category).replace(/^\S+\s/, '')}`;
  } else {
    document.getElementById('recentMetric').textContent = '—';
    document.getElementById('recentMetricLabel').textContent = 'No entries yet';
  }

  // Unique categories
  const uniqueCategories = new Set(healthData.map(e => e.category));
  document.getElementById('activeCategories').textContent = uniqueCategories.size;

  // Update chart
  renderChart(healthData);
}

// ── Chart ──
let healthChart = null;

function renderChart(data) {
  const ctx = document.getElementById('healthChart');
  if (!ctx) return;

  // Get last 10 entries that have numeric values
  const numericEntries = data
    .filter(e => !isNaN(parseFloat(e.value)))
    .slice(0, 10)
    .reverse();

  if (healthChart) {
    healthChart.destroy();
  }

  healthChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: numericEntries.map(e => formatShortDate(e.date)),
      datasets: [{
        label: 'Health Metrics',
        data: numericEntries.map(e => parseFloat(e.value)),
        borderColor: '#00d4aa',
        backgroundColor: 'rgba(0, 212, 170, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#00d4aa',
        pointBorderColor: '#0f1117',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: 'rgba(30, 34, 46, 0.95)',
          titleColor: '#e8eaed',
          bodyColor: '#9aa0ab',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 12,
        },
      },
      scales: {
        x: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: { color: '#5f6672', font: { size: 11, family: 'Inter' } },
        },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: { color: '#5f6672', font: { size: 11, family: 'Inter' } },
        },
      },
    },
  });
}

// ── Dropdown Menu ──
function initDropdown() {
  const trigger = document.getElementById('dropdownTrigger');
  const dropdown = document.getElementById('profileDropdown');

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('open');
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target)) {
      dropdown.classList.remove('open');
    }
  });

  // Close dropdown on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      dropdown.classList.remove('open');
    }
  });
}

function goToSettings() {
  // Navigate to the Settings tab
  const navItems = document.querySelectorAll('.nav-item');
  const sections = document.querySelectorAll('.section');

  navItems.forEach(n => n.classList.remove('active'));
  document.getElementById('navSettings').classList.add('active');

  sections.forEach(s => s.classList.remove('active'));
  document.getElementById('settings').classList.add('active');

  updatePageHeader('settings');

  // Close dropdown
  document.getElementById('profileDropdown').classList.remove('open');
}

// ── Theme Toggle (Dark / Light Mode) ──
function initTheme() {
  const toggle = document.getElementById('themeToggle');
  const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);

  // Default is dark mode (toggle checked = dark)
  if (savedTheme === 'light') {
    document.body.classList.add('light-mode');
    toggle.checked = false;
    updateThemeIcon(false);
  } else {
    toggle.checked = true;
    updateThemeIcon(true);
  }

  toggle.addEventListener('change', () => {
    const isDark = toggle.checked;
    document.body.classList.toggle('light-mode', !isDark);
    localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    updateThemeIcon(isDark);
    showToast(isDark ? 'Dark mode enabled' : 'Light mode enabled', 'info');
  });
}

function updateThemeIcon(isDark) {
  const iconEl = document.querySelector('.theme-toggle-item .dropdown-item-icon');
  if (iconEl) {
    iconEl.textContent = isDark ? '🌙' : '☀️';
  }
}

// ── Settings / Profile ──
function initSettings() {
  const profile = loadProfile();
  document.getElementById('profileName').value = profile.name || '';
  document.getElementById('profileAge').value = profile.age || '';
  document.getElementById('profileBloodGroup').value = profile.bloodGroup || '';

  updateAvatarInitial(profile.name);
  syncDropdownProfile(profile.name);
}

function saveProfile() {
  const profile = {
    name: document.getElementById('profileName').value.trim(),
    age: document.getElementById('profileAge').value.trim(),
    bloodGroup: document.getElementById('profileBloodGroup').value,
  };

  saveData(STORAGE_KEYS.PROFILE, null); // clear
  localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));

  updateAvatarInitial(profile.name);
  syncDropdownProfile(profile.name);
  showToast('Profile saved successfully!');
}

function updateAvatarInitial(name) {
  const avatar = document.getElementById('profileAvatar');
  if (avatar) {
    avatar.textContent = name ? name.charAt(0).toUpperCase() : '👤';
  }
}

function syncDropdownProfile(name) {
  // If no name from profile, try session
  if (!name) {
    try {
      const session = JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION) || '{}');
      name = session.name || '';
    } catch { /* ignore */ }
  }
  const dropdownAvatar = document.getElementById('dropdownAvatar');
  const dropdownName = document.getElementById('dropdownUserName');
  if (dropdownAvatar) {
    dropdownAvatar.textContent = name ? name.charAt(0).toUpperCase() : '👤';
  }
  if (dropdownName) {
    dropdownName.textContent = name || 'User';
  }
}

function handleLogout() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  window.location.href = 'login.html';
}

function clearAllData() {
  if (confirm('Are you sure you want to clear ALL health data and reports? This cannot be undone.')) {
    localStorage.removeItem(STORAGE_KEYS.HEALTH_DATA);
    localStorage.removeItem(STORAGE_KEYS.REPORTS);
    showToast('All data cleared', 'info');
    renderHealthTable();
    renderReportsList();
    updateDashboard();
  }
}

// ── Utility: Date Formatting ──
function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatShortDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

// ── BMI Calculator ──
function calculateBMI() {
  const heightCm = parseFloat(document.getElementById('bmiHeight').value);
  const weightKg = parseFloat(document.getElementById('bmiWeight').value);
  const result = document.getElementById('bmiResult');

  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) {
    result.innerHTML = '<div class="bmi-placeholder">Enter height & weight to calculate</div>';
    return;
  }

  const heightM = heightCm / 100;
  const bmi = (weightKg / (heightM * heightM)).toFixed(1);

  let category, catClass;
  if (bmi < 18.5) { category = 'Underweight'; catClass = 'underweight'; }
  else if (bmi < 25) { category = 'Normal'; catClass = 'normal'; }
  else if (bmi < 30) { category = 'Overweight'; catClass = 'overweight'; }
  else { category = 'Obese'; catClass = 'obese'; }

  const idealMin = (18.5 * heightM * heightM).toFixed(1);
  const idealMax = (24.9 * heightM * heightM).toFixed(1);

  result.innerHTML = `
    <div class="bmi-value">${bmi}</div>
    <span class="bmi-category ${catClass}">${category}</span>
    <div class="bmi-detail">Healthy range: ${idealMin} – ${idealMax} kg for your height</div>
  `;
}

// ── Image Preview ──
function openImagePreview(dataUrl) {
  document.getElementById('previewImage').src = dataUrl;
  document.getElementById('imagePreviewModal').classList.add('open');
}

function closeImagePreview() {
  document.getElementById('imagePreviewModal').classList.remove('open');
  document.getElementById('previewImage').src = '';
}

// ── Export Data ──
function exportAsJSON() {
  const data = loadData(STORAGE_KEYS.HEALTH_DATA);
  if (data.length === 0) {
    showToast('No data to export', 'error');
    return;
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  downloadFile(blob, 'healthvault-data.json');
  showToast('Data exported as JSON!');
}

function exportAsCSV() {
  const data = loadData(STORAGE_KEYS.HEALTH_DATA);
  if (data.length === 0) {
    showToast('No data to export', 'error');
    return;
  }
  const headers = ['Category', 'Value', 'Unit', 'Date', 'Notes'];
  const rows = data.map(e => [
    e.category,
    e.value,
    e.unit,
    e.date,
    (e.notes || '').replace(/,/g, ';'),
  ]);
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  downloadFile(blob, 'healthvault-data.csv');
  showToast('Data exported as CSV!');
}

function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── Reminders ──
let reminderIntervals = {};

function addReminder() {
  const text = document.getElementById('reminderText').value.trim();
  const time = document.getElementById('reminderTime').value;
  const repeat = document.getElementById('reminderRepeat').value;

  if (!text) {
    showToast('Please enter a reminder', 'error');
    return;
  }

  const reminder = {
    id: Date.now(),
    text,
    time: time || null,
    repeat,
    active: true,
    createdAt: new Date().toISOString(),
  };

  const reminders = loadData(STORAGE_KEYS.REMINDERS);
  reminders.unshift(reminder);
  saveData(STORAGE_KEYS.REMINDERS, reminders);

  document.getElementById('reminderText').value = '';
  document.getElementById('reminderTime').value = '';

  showToast('Reminder added! 🔔');
  renderReminders();
  scheduleReminder(reminder);
}

function deleteReminder(id) {
  let reminders = loadData(STORAGE_KEYS.REMINDERS);
  reminders = reminders.filter(r => r.id !== id);
  saveData(STORAGE_KEYS.REMINDERS, reminders);
  clearReminderInterval(id);
  showToast('Reminder deleted', 'info');
  renderReminders();
}

function toggleReminder(id) {
  const reminders = loadData(STORAGE_KEYS.REMINDERS);
  const index = reminders.findIndex(r => r.id === id);
  if (index === -1) return;

  reminders[index].active = !reminders[index].active;
  saveData(STORAGE_KEYS.REMINDERS, reminders);

  if (reminders[index].active) {
    scheduleReminder(reminders[index]);
    showToast('Reminder resumed', 'info');
  } else {
    clearReminderInterval(id);
    showToast('Reminder paused', 'info');
  }
  renderReminders();
}

function getRepeatLabel(repeat) {
  const labels = { once: 'Once', daily: 'Daily', hourly: 'Every hour' };
  return labels[repeat] || repeat;
}

function formatTime12(time24) {
  if (!time24) return 'Any time';
  const [h, m] = time24.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}

function renderReminders() {
  const reminders = loadData(STORAGE_KEYS.REMINDERS);
  const list = document.getElementById('reminderList');

  if (reminders.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">🔔</span>
        <p>No reminders yet. Add one above!</p>
      </div>
    `;
    return;
  }

  list.innerHTML = reminders.map(r => `
    <li class="reminder-item ${r.active ? '' : 'paused'}">
      <span class="reminder-icon">${r.active ? '🔔' : '🔕'}</span>
      <div class="reminder-info">
        <div class="reminder-text">${r.text}</div>
        <div class="reminder-meta">⏰ ${formatTime12(r.time)} · ${getRepeatLabel(r.repeat)}</div>
      </div>
      <div class="reminder-actions">
        <button class="toggle-btn" onclick="toggleReminder(${r.id})" title="${r.active ? 'Pause' : 'Resume'}">
          ${r.active ? '⏸' : '▶'}
        </button>
        <button class="delete-btn" onclick="deleteReminder(${r.id})" title="Delete">🗑️</button>
      </div>
    </li>
  `).join('');
}

// ── Reminder Scheduling ──
function scheduleReminder(reminder) {
  if (!reminder.active) return;
  clearReminderInterval(reminder.id);

  if (reminder.repeat === 'hourly') {
    // Check every minute, fire every hour
    reminderIntervals[reminder.id] = setInterval(() => {
      fireReminderNotification(reminder);
    }, 60 * 60 * 1000); // 1 hour
    // Also fire one soon (after 2 seconds) as a preview
    setTimeout(() => {
      if (reminder.active) fireReminderNotification(reminder);
    }, 2000);
  } else if (reminder.repeat === 'daily' && reminder.time) {
    // Check every minute if it's the right time
    reminderIntervals[reminder.id] = setInterval(() => {
      const now = new Date();
      const [h, m] = reminder.time.split(':');
      if (now.getHours() === parseInt(h) && now.getMinutes() === parseInt(m)) {
        fireReminderNotification(reminder);
      }
    }, 60 * 1000);
  } else if (reminder.repeat === 'once' && reminder.time) {
    // Check every minute
    reminderIntervals[reminder.id] = setInterval(() => {
      const now = new Date();
      const [h, m] = reminder.time.split(':');
      if (now.getHours() === parseInt(h) && now.getMinutes() === parseInt(m)) {
        fireReminderNotification(reminder);
        // Auto-deactivate after firing
        const reminders = loadData(STORAGE_KEYS.REMINDERS);
        const idx = reminders.findIndex(r => r.id === reminder.id);
        if (idx !== -1) {
          reminders[idx].active = false;
          saveData(STORAGE_KEYS.REMINDERS, reminders);
          clearReminderInterval(reminder.id);
          renderReminders();
        }
      }
    }, 60 * 1000);
  }
}

function clearReminderInterval(id) {
  if (reminderIntervals[id]) {
    clearInterval(reminderIntervals[id]);
    delete reminderIntervals[id];
  }
}

function fireReminderNotification(reminder) {
  // In-app toast
  showToast(`🔔 Reminder: ${reminder.text}`, 'info');

  // Browser notification
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('HealthLog Reminder', {
      body: reminder.text,
      icon: '🩺',
    });
  }
}

function requestNotificationPermission() {
  if (!('Notification' in window)) {
    showToast('Your browser does not support notifications', 'error');
    return;
  }

  Notification.requestPermission().then(perm => {
    updateNotifStatus();
    if (perm === 'granted') {
      showToast('Notifications enabled! ✅');
    } else {
      showToast('Notification permission denied', 'error');
    }
  });
}

function updateNotifStatus() {
  const el = document.getElementById('notifStatus');
  if (!el) return;
  if (!('Notification' in window)) {
    el.textContent = 'Not supported';
  } else if (Notification.permission === 'granted') {
    el.textContent = '✅ Enabled';
  } else if (Notification.permission === 'denied') {
    el.textContent = '❌ Denied';
  } else {
    el.textContent = 'Not enabled';
  }
}

function initReminders() {
  renderReminders();
  updateNotifStatus();
  // Schedule all active reminders
  const reminders = loadData(STORAGE_KEYS.REMINDERS);
  reminders.filter(r => r.active).forEach(r => scheduleReminder(r));
}

// ── Initialize App ──
document.addEventListener('DOMContentLoaded', () => {
  // Set today's date as default
  const dateInput = document.getElementById('entryDate');
  if (dateInput) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }

  initNavigation();
  initCategories();
  initDropzone();
  initSettings();
  initDropdown();
  initTheme();
  initReminders();

  renderHealthTable();
  renderReportsList();
  updateDashboard();

  updateUnitPlaceholder();
});
