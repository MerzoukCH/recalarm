/* ============================================================
   RECALARMZ — app.js
   Logique principale : navigation, calculs, localStorage
   ============================================================ */

/* ==================== CONSTANTES TARIFS ==================== */

const TARIFS_MISSION = {
  'INST-M': 98.00,
  'INST-A': 81.76,
  'INST-P': 92.82,
  'SAV':    33.11,
  'RESI':   22.05,
  'IAN':    44.10,
  'SAN':     7.35,
};

const TARIFS_EXT = {
  codo:    5.88,
  clavier: 8.26,
  se:     13.86,
  gsm:    13.86,
  campaw: 32.90,
  cam:    18.90,
};

const TARIF_KM = 0.34;
const FRANCHISE_KM = 20;          // km offerts pour installations
const TYPES_INSTALLATION = ['INST-M', 'INST-A', 'INST-P'];

// Objectif mensuel pour le cercle (modifiable)
const OBJECTIF_MENSUEL = 6000;

/* ==================== ÉTAT DE L'APPLICATION ==================== */

let currentYear  = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0-indexed
let currentDay   = null;    // date ISO (yyyy-mm-dd) de la journée affichée
let editingId    = null;    // ID de la mission en cours d'édition
let currentType  = null;    // type de mission affiché dans page-type

/* ==================== UTILITAIRES ==================== */

/**
 * Génère un ID unique (timestamp + random)
 */
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

/**
 * Formate un nombre en euros : 1234.5 → "1 234,50 €"
 */
function formatEur(val) {
  return val.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

/**
 * Formate une date ISO en texte lisible : "2025-06-15" → "15 juin 2025"
 */
function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * Retourne le nom du mois courant (navigateur)
 */
function getMonthName(year, month) {
  return new Date(year, month, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

/**
 * Calcule la couleur du CA mensuel selon le montant
 */
function getCaColor(amount) {
  if (amount < 1000) return 'ca-red';
  if (amount < 2000) return 'ca-rose';
  if (amount < 3000) return 'ca-orange';
  if (amount < 4000) return 'ca-blue';
  if (amount < 5000) return 'ca-green';
  if (amount < 6000) return 'ca-violet';
  return 'ca-gold';
}

/* ==================== CALCUL PRIX MISSION ==================== */

/**
 * Calcule le prix total d'une mission à partir de ses données.
 * @param {Object} m - données de la mission
 * @returns {Object} détail des calculs
 */
function calculerMission(m) {
  const typePrix  = TARIFS_MISSION[m.mission] || 0;
  const codoPrix  = parseInt(m.codo    || 0) * TARIFS_EXT.codo;
  const clavPrix  = parseInt(m.clavier || 0) * TARIFS_EXT.clavier;
  const sePrix    = parseInt(m.se      || 0) * TARIFS_EXT.se;
  const gsmPrix   = parseInt(m.gsm     || 0) * TARIFS_EXT.gsm;
  const campawPrix = parseInt(m.campaw || 0) * TARIFS_EXT.campaw;
  const camPrix    = parseInt(m.cam    || 0) * TARIFS_EXT.cam;
  const extTotal  = codoPrix + clavPrix + sePrix + gsmPrix + campawPrix + camPrix;

  const km = parseInt(m.km || 0);
  let kmFactures = 0;

  if (TYPES_INSTALLATION.includes(m.mission)) {
    kmFactures = Math.max(0, km - FRANCHISE_KM);
  } else {
    kmFactures = km;
  }

  const kmPrix = kmFactures * TARIF_KM;
  const total  = typePrix + extTotal + kmPrix;

  return {
    typePrix,
    codoPrix, clavPrix, sePrix, gsmPrix, campawPrix, camPrix,
    extTotal,
    km, kmFactures, kmPrix,
    total,
  };
}

/* ==================== LOCALSTORAGE ==================== */

/**
 * Charge toutes les missions depuis localStorage.
 * @returns {Array} liste des missions
 */
function getMissions() {
  try {
    return JSON.parse(localStorage.getItem('recalarm_missions') || '[]');
  } catch { return []; }
}

/**
 * Sauvegarde la liste des missions.
 */
function saveMissions(missions) {
  localStorage.setItem('recalarm_missions', JSON.stringify(missions));
}

/**
 * Ajoute ou met à jour une mission.
 */
function upsertMission(mission) {
  const list = getMissions();
  const idx  = list.findIndex(m => m.id === mission.id);
  if (idx >= 0) {
    list[idx] = mission;
  } else {
    list.push(mission);
  }
  saveMissions(list);
}

/**
 * Retourne les missions d'un mois donné.
 */
function getMissionsOfMonth(year, month) {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  return getMissions().filter(m => m.date && m.date.startsWith(prefix));
}

/**
 * Retourne les missions d'un jour donné.
 */
function getMissionsOfDay(dateISO) {
  return getMissions().filter(m => m.date === dateISO);
}

/* ==================== NAVIGATION / PAGES ==================== */

/**
 * Affiche une page par son ID.
 */
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById(pageId);
  if (page) page.classList.add('active');
  window.scrollTo(0, 0);
}

/* ==================== PARTICULES ==================== */

function initParticles() {
  const container = document.getElementById('particles-container');
  const colors = ['#7B2CBF', '#D0005F', '#FF7B00', '#FFB700', '#FFECD1'];
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 6 + 3;
    const left = Math.random() * 100;
    const duration = Math.random() * 15 + 10;
    const delay = Math.random() * 15;
    const color = colors[Math.floor(Math.random() * colors.length)];

    p.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${left}%;
      bottom: -${size}px;
      background: ${color};
      animation-duration: ${duration}s;
      animation-delay: ${delay}s;
      opacity: 0;
      box-shadow: 0 0 ${size * 2}px ${color};
    `;
    container.appendChild(p);
  }
}

/* ==================== TOAST ==================== */

let toastTimeout = null;

function showToast(msg, type = 'default') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    el.classList.remove('show');
  }, 2800);
}

/* ==================== DASHBOARD ==================== */

function renderDashboard() {
  // Labels mois
  const label = getMonthName(currentYear, currentMonth);
  document.getElementById('current-month-label').textContent =
    label.charAt(0).toUpperCase() + label.slice(1);
  document.getElementById('month-nav-label').textContent =
    label.charAt(0).toUpperCase() + label.slice(1);

  const missions = getMissionsOfMonth(currentYear, currentMonth);

  // Calcul CA mensuel
  const caMensuel = missions.reduce((sum, m) => sum + calculerMission(m).total, 0);

  // Affichage CA avec couleur dynamique
  const caEl = document.getElementById('ca-mensuel');
  const caColor = getCaColor(caMensuel);
  caEl.textContent = formatEur(caMensuel);
  // Supprimer anciennes classes couleur
  caEl.className = 'ca-amount ' + caColor;

  // Objectif %
  const pct = Math.min(100, Math.round((caMensuel / OBJECTIF_MENSUEL) * 100));
  document.getElementById('ca-objectif-pct').textContent = pct + '% objectif';

  // Animation du cercle
  // Circonférence = 2πr = 2 * π * 68 ≈ 427
  const circ = 427;
  const offset = circ - (pct / 100) * circ;
  const ring = document.getElementById('ring-fill');
  ring.style.strokeDashoffset = offset;

  // Couleur du ring selon CA
  const ringColors = {
    'ca-red':    '#FF4444',
    'ca-rose':   '#FF6B9D',
    'ca-orange': '#FF7B00',
    'ca-blue':   '#4FC3F7',
    'ca-green':  '#66BB6A',
    'ca-violet': '#CE93D8',
    'ca-gold':   '#FFB700',
  };
  ring.style.stroke = ringColors[caColor] || '#FFB700';

  // Stats par type de mission
  const TYPES = ['INST-M', 'INST-A', 'INST-P', 'SAV', 'RESI', 'IAN', 'SAN'];
  const counts = {};
  TYPES.forEach(t => counts[t] = 0);
  let totalKmFactures = 0;
  let totalKmEuros    = 0;
  missions.forEach(m => {
    if (counts[m.mission] !== undefined) counts[m.mission]++;
    const c = calculerMission(m);
    totalKmFactures += c.kmFactures;
    totalKmEuros    += c.kmPrix;
  });

  const grid = document.getElementById('stats-grid');
  grid.innerHTML = TYPES.map(t => `
    <div class="stat-item" data-type="${t}" role="button" tabindex="0"
         title="Voir synthèse ${t}" aria-label="Synthèse ${t}">
      <span class="stat-type">${t}</span>
      <span class="stat-count">${counts[t]}</span>
      <span class="tap-ripple">›</span>
    </div>
  `).join('');

  // Événements clic sur chaque stat-item
  grid.querySelectorAll('.stat-item').forEach(el => {
    const openType = () => {
      if (counts[el.dataset.type] === 0) {
        showToast('Aucune mission ' + el.dataset.type + ' ce mois', 'error');
        return;
      }
      openTypePage(el.dataset.type);
    };
    el.addEventListener('click', openType);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') openType(); });
  });

  document.getElementById('total-km').textContent     = totalKmFactures + ' km';
  document.getElementById('total-km-eur').textContent = formatEur(totalKmEuros);

  // Liste des journées
  const byDay = {};
  missions.forEach(m => {
    if (!byDay[m.date]) byDay[m.date] = [];
    byDay[m.date].push(m);
  });

  const sortedDays = Object.keys(byDay).sort((a, b) => b.localeCompare(a));
  const daysList = document.getElementById('days-list');

  if (sortedDays.length === 0) {
    daysList.innerHTML = '<p class="empty-state">Aucune mission ce mois-ci</p>';
    return;
  }

  daysList.innerHTML = sortedDays.map(date => {
    const dayMissions = byDay[date];
    const caJour = dayMissions.reduce((s, m) => s + calculerMission(m).total, 0);
    const count  = dayMissions.length;
    const label  = formatDate(date);
    return `
      <div class="day-item" data-date="${date}" role="button" tabindex="0" aria-label="${label}">
        <div>
          <div class="day-date">${label}</div>
          <div class="day-missions-count">${count} mission${count > 1 ? 's' : ''}</div>
        </div>
        <div style="display:flex;align-items:center;gap:4px">
          <span class="day-ca">${formatEur(caJour)}</span>
          <span class="day-arrow">›</span>
        </div>
      </div>
    `;
  }).join('');

  // Événements sur chaque journée
  daysList.querySelectorAll('.day-item').forEach(el => {
    el.addEventListener('click', () => openDayPage(el.dataset.date));
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') openDayPage(el.dataset.date);
    });
  });
}

/* ==================== PAGE JOURNALIÈRE ==================== */

function openDayPage(dateISO) {
  currentDay = dateISO;
  document.getElementById('day-page-title').textContent = formatDate(dateISO);
  renderDayPage(dateISO);
  showPage('page-day');
}

function renderDayPage(dateISO) {
  const missions = getMissionsOfDay(dateISO);
  const list = document.getElementById('day-missions-list');

  if (missions.length === 0) {
    list.innerHTML = '<p class="empty-state">Aucune mission ce jour</p>';
    document.getElementById('day-total-amount').textContent = '0,00 €';
    return;
  }

  let totalJour = 0;

  list.innerHTML = missions.map(m => {
    const c = calculerMission(m);
    totalJour += c.total;

    const rows = [];
    rows.push({ label: `Mission ${m.mission}`, val: formatEur(c.typePrix) });

    if (parseInt(m.codo)    > 0) rows.push({ label: `CO-DO × ${m.codo}`,      val: formatEur(c.codoPrix) });
    if (parseInt(m.clavier) > 0) rows.push({ label: `Clavier × ${m.clavier}`, val: formatEur(c.clavPrix) });
    if (parseInt(m.se)      > 0) rows.push({ label: `SE × ${m.se}`,           val: formatEur(c.sePrix) });
    if (parseInt(m.gsm)     > 0) rows.push({ label: `GSM × ${m.gsm}`,         val: formatEur(c.gsmPrix) });
    if (parseInt(m.campaw)  > 0) rows.push({ label: `CAM+PAW × ${m.campaw}`,  val: formatEur(c.campawPrix) });
    if (parseInt(m.cam)     > 0) rows.push({ label: `CAM × ${m.cam}`,         val: formatEur(c.camPrix) });

    if (c.km > 0) {
      if (TYPES_INSTALLATION.includes(m.mission) && c.km <= FRANCHISE_KM) {
        rows.push({ label: `Kilométrage (${c.km} km — franchise)`, val: '0,00 €' });
      } else if (c.kmFactures > 0) {
        rows.push({ label: `Kilométrage (${c.kmFactures} km × 0,34 €)`, val: formatEur(c.kmPrix) });
      }
    }

    const rowsHTML = rows.map(r => `
      <div class="mission-row">
        <span class="mission-row-label">${r.label}</span>
        <span class="mission-row-value">${r.val}</span>
      </div>
    `).join('');

    return `
      <div class="mission-card">
        <div class="mission-header">
          <span class="mission-type-badge">🔐 ${m.mission}</span>
          <span class="mission-numero">${m.numero || ''}</span>
        </div>
        <div class="mission-rows">${rowsHTML}</div>
        <div class="mission-total-row">
          <span class="mission-total-label">Total mission</span>
          <span class="mission-total-value">${formatEur(c.total)}</span>
        </div>
        <button class="btn-edit-mission" data-id="${m.id}">✏️ Modifier cette mission</button>
      </div>
    `;
  }).join('');

  document.getElementById('day-total-amount').textContent = formatEur(totalJour);

  // Boutons modifier
  list.querySelectorAll('.btn-edit-mission').forEach(btn => {
    btn.addEventListener('click', () => openEditMission(btn.dataset.id));
  });
}

/* ==================== FORMULAIRE ==================== */

function openAddMission() {
  editingId = null;
  document.getElementById('form-page-title').textContent = 'Nouvelle mission';
  document.getElementById('btn-save-mission').innerHTML = '<span class="btn-icon">💾</span> Enregistrer';

  // Réinitialiser le formulaire
  document.getElementById('mission-form').reset();
  document.getElementById('field-id').value        = '';
  document.getElementById('field-ian-raison').value = '';
  document.getElementById('field-campaw').value    = '0';
  document.getElementById('field-cam').value       = '0';

  // Date par défaut = aujourd'hui
  document.getElementById('field-date').value = new Date().toISOString().slice(0, 10);

  toggleIANField();

  updatePreviewPrice();
  triggerFormCardAnimation();
  showPage('page-form');
}

function openEditMission(id) {
  const missions = getMissions();
  const m = missions.find(x => x.id === id);
  if (!m) return;

  editingId = id;
  document.getElementById('form-page-title').textContent = 'Modifier mission';
  document.getElementById('btn-save-mission').innerHTML = '<span class="btn-icon">✏️</span> Mettre à jour';

  // Pré-remplir les champs
  document.getElementById('field-id').value            = m.id;
  document.getElementById('field-date').value          = m.date;
  document.getElementById('field-numero').value        = m.numero      || '';
  document.getElementById('field-mission').value       = m.mission     || '';
  document.getElementById('field-codo').value          = m.codo        || '0';
  document.getElementById('field-clavier').value       = m.clavier     || '0';
  document.getElementById('field-se').value            = m.se          || '0';
  document.getElementById('field-gsm').value           = m.gsm         || '0';
  document.getElementById('field-campaw').value        = m.campaw      || '0';
  document.getElementById('field-cam').value           = m.cam         || '0';
  document.getElementById('field-km').value            = m.km          || '0';
  document.getElementById('field-ian-raison').value   = m.ianRaison   || '';
  toggleIANField();

  updatePreviewPrice();
  triggerFormCardAnimation();
  showPage('page-form');
}

function triggerFormCardAnimation() {
  const card = document.getElementById('form-card');
  card.classList.remove('appear');
  void card.offsetWidth; // reflow
  card.classList.add('appear');
}

/**
 * Affiche/masque le champ raison d'annulation selon la mission sélectionnée.
 */
function toggleIANField() {
  const mission = document.getElementById('field-mission').value;
  const group   = document.getElementById('field-ian-group');
  group.style.display = (mission === 'IAN') ? 'flex' : 'none';
}

/**
 * Met à jour l'aperçu du prix en temps réel.
 */
function updatePreviewPrice() {
  toggleIANField();
  const m = readFormData();
  if (!m.mission) {
    document.getElementById('preview-amount').textContent = '0,00 €';
    return;
  }
  const c = calculerMission(m);
  document.getElementById('preview-amount').textContent = formatEur(c.total);
}

/**
 * Lit les données du formulaire.
 */
function readFormData() {
  return {
    id:         document.getElementById('field-id').value      || genId(),
    date:       document.getElementById('field-date').value,
    numero:     document.getElementById('field-numero').value.trim(),
    mission:    document.getElementById('field-mission').value,
    codo:       document.getElementById('field-codo').value,
    clavier:    document.getElementById('field-clavier').value,
    se:         document.getElementById('field-se').value,
    gsm:        document.getElementById('field-gsm').value,
    campaw:     document.getElementById('field-campaw').value,
    cam:        document.getElementById('field-cam').value,
    km:         document.getElementById('field-km').value       || '0',
    ianRaison:  document.getElementById('field-ian-raison').value.trim(),
  };
}

/* ==================== ÉVÉNEMENTS PRINCIPAUX ==================== */

document.addEventListener('DOMContentLoaded', () => {

  // Init particules
  initParticles();

  // Rendu initial du dashboard
  renderDashboard();

  /* --- Navigation mois --- */
  document.getElementById('btn-prev-month').addEventListener('click', () => {
    currentMonth--;
    if (currentMonth < 0) { currentMonth = 11; currentYear--; }
    renderDashboard();
  });

  document.getElementById('btn-next-month').addEventListener('click', () => {
    currentMonth++;
    if (currentMonth > 11) { currentMonth = 0; currentYear++; }
    renderDashboard();
  });

  /* --- Bouton ajouter mission --- */
  document.getElementById('btn-add-mission').addEventListener('click', openAddMission);

  /* --- Retour depuis formulaire --- */
  document.getElementById('btn-back-form').addEventListener('click', () => {
    if (editingId && currentType && !currentDay) {
      // Retour vers page type si édition depuis là
      renderTypePage(currentType);
      showPage('page-type');
    } else if (editingId && currentDay) {
      // Retour vers page journalière
      renderDayPage(currentDay);
      showPage('page-day');
    } else {
      renderDashboard();
      showPage('page-dashboard');
    }
  });

  /* --- Retour depuis page journalière --- */
  document.getElementById('btn-back-day').addEventListener('click', () => {
    renderDashboard();
    showPage('page-dashboard');
  });

  document.getElementById('btn-accueil-from-day').addEventListener('click', () => {
    renderDashboard();
    showPage('page-dashboard');
  });

  /* --- Retour depuis page synthèse type --- */
  document.getElementById('btn-back-type').addEventListener('click', () => {
    renderDashboard();
    showPage('page-dashboard');
  });

  /* --- PDF depuis page synthèse type --- */
  document.getElementById('btn-pdf-type').addEventListener('click', () => {
    if (typeof generatePDFType === 'function') {
      const missions = getMissionsOfMonth(currentYear, currentMonth)
        .filter(m => m.mission === currentType);
      generatePDFType(currentType, currentYear, currentMonth, missions);
    }
  });

  /* --- Aperçu prix en temps réel --- */
  ['field-mission','field-codo','field-clavier','field-se','field-gsm','field-campaw','field-cam','field-km']
    .forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', updatePreviewPrice);
      if (el && el.type === 'number') el.addEventListener('input', updatePreviewPrice);
    });

  /* --- Soumission du formulaire --- */
  document.getElementById('mission-form').addEventListener('submit', (e) => {
    e.preventDefault();
    handleFormSubmit();
  });

  /* --- Bouton Synthèse CA → ouvrir modal choix --- */
  document.getElementById('btn-synthese-ca').addEventListener('click', () => {
    const missions = getMissionsOfMonth(currentYear, currentMonth);
    if (missions.length === 0) {
      showToast('Aucune mission ce mois-ci', 'error');
      return;
    }
    openModal('modal-pdf-choice');
  });

  /* --- Modal choix : PDF mensuel --- */
  document.getElementById('btn-choice-mensuel').addEventListener('click', () => {
    closeModal('modal-pdf-choice');
    const missions = getMissionsOfMonth(currentYear, currentMonth);
    if (typeof generatePDFMensuel === 'function') {
      generatePDFMensuel(currentYear, currentMonth, missions);
    }
  });

  /* --- Modal choix : PDF journalier → ouvrir sélecteur de dates --- */
  document.getElementById('btn-choice-journalier').addEventListener('click', () => {
    closeModal('modal-pdf-choice');
    setTimeout(() => openDatePicker(), 200);
  });

  /* --- Fermeture modal choix --- */
  document.getElementById('btn-modal-cancel').addEventListener('click', () => closeModal('modal-pdf-choice'));
  document.getElementById('modal-pdf-choice').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal('modal-pdf-choice');
  });

  /* --- Fermeture date picker --- */
  document.getElementById('btn-datepicker-cancel').addEventListener('click', () => closeModal('modal-date-picker'));
  document.getElementById('modal-date-picker').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal('modal-date-picker');
  });

  /* --- Confirmer sélection dates PDF journalier --- */
  document.getElementById('btn-datepicker-confirm').addEventListener('click', () => {
    const selected = [...document.querySelectorAll('.date-picker-item.selected')]
      .map(el => el.dataset.date);
    if (selected.length === 0) {
      showToast('⚠️ Sélectionnez au moins une date', 'error');
      return;
    }
    closeModal('modal-date-picker');
    if (typeof generatePDFJournalierMulti === 'function') {
      generatePDFJournalierMulti(selected);
    }
  });

  /* --- PDF journalier depuis page journalière --- */
  document.getElementById('btn-pdf-journalier').addEventListener('click', () => {
    if (!currentDay) return;
    const missions = getMissionsOfDay(currentDay);
    if (missions.length === 0) {
      showToast('Aucune mission ce jour', 'error');
      return;
    }
    if (typeof generatePDFJournalierMulti === 'function') {
      generatePDFJournalierMulti([currentDay]);
    }
  });

});

/* ==================== GESTION SOUMISSION FORMULAIRE ==================== */

function handleFormSubmit() {
  const m = readFormData();

  // Validation basique
  if (!m.date) {
    showToast('⚠️ Veuillez saisir une date', 'error');
    return;
  }
  if (!m.mission) {
    showToast('⚠️ Veuillez choisir un type de mission', 'error');
    return;
  }

  // Afficher spinner
  const spinner = document.getElementById('spinner-overlay');
  spinner.classList.add('visible');

  // Simulation délai (2.5 secondes) puis sauvegarde
  setTimeout(() => {
    upsertMission(m);
    spinner.classList.remove('visible');

    const isEdit = !!editingId;

    if (isEdit && currentType && !currentDay) {
      // Retourner à la page synthèse type
      renderTypePage(currentType);
      showPage('page-type');
    } else if (isEdit && currentDay) {
      // Retourner à la page journalière
      renderDayPage(currentDay);
      showPage('page-day');
    } else {
      // Retourner au dashboard sur le bon mois
      const [y, mo] = m.date.split('-').map(Number);
      currentYear  = y;
      currentMonth = mo - 1;
      renderDashboard();
      showPage('page-dashboard');
    }

    showToast(isEdit ? '✅ Mission mise à jour !' : '✅ Mission enregistrée !', 'success');

  }, 2500);
}

/* ==================== PAGE SYNTHÈSE PAR TYPE ==================== */

const TYPE_LABELS = {
  'INST-M': 'Installation Maison',
  'INST-A': 'Installation Appartement',
  'INST-P': 'Installation Pro',
  'SAV':    'Service Après-Vente',
  'RESI':   'Résiliation',
  'IAN':    'Intervention Annulée',
  'SAN':    'Sans Alarme',
};

function openTypePage(type) {
  currentType = type;
  document.getElementById('type-page-title').textContent = type;
  renderTypePage(type);
  showPage('page-type');
}

function renderTypePage(type) {
  const missions = getMissionsOfMonth(currentYear, currentMonth)
    .filter(m => m.mission === type)
    .sort((a, b) => a.date.localeCompare(b.date));

  // CA total + km
  const caTotal   = missions.reduce((s, m) => s + calculerMission(m).total, 0);
  const kmTotal   = missions.reduce((s, m) => s + calculerMission(m).kmFactures, 0);

  document.getElementById('type-ca-amount').textContent     = formatEur(caTotal);
  document.getElementById('type-mission-count').textContent = missions.length;
  document.getElementById('type-km-count').textContent      = kmTotal + ' km';

  // Couleur CA card selon montant
  const caEl = document.getElementById('type-ca-amount');
  caEl.className = 'type-ca-amount ' + getCaColor(caTotal);

  // Bloc IAN raisons
  const ianBlock = document.getElementById('type-ian-block');
  const ianList  = document.getElementById('type-ian-list');
  if (type === 'IAN') {
    const withRaison = missions.filter(m => m.ianRaison && m.ianRaison.trim());
    ianBlock.style.display = 'block';
    if (withRaison.length === 0) {
      ianList.innerHTML = '<p class="empty-state" style="padding:10px 0">Aucune raison saisie</p>';
    } else {
      ianList.innerHTML = withRaison.map(m => `
        <div class="ian-item">
          <span class="ian-item-date">${formatDate(m.date).split(' ').slice(0,2).join(' ')}</span>
          <span class="ian-item-raison">${escapeHtml(m.ianRaison)}</span>
        </div>
      `).join('');
    }
  } else {
    ianBlock.style.display = 'none';
  }

  // Liste des missions
  const list = document.getElementById('type-missions-list');
  if (missions.length === 0) {
    list.innerHTML = '<p class="empty-state">Aucune mission</p>';
    return;
  }

  list.innerHTML = missions.map(m => {
    const c = calculerMission(m);
    const rows = [];
    rows.push({ label: 'Mission ' + m.mission, val: formatEur(c.typePrix) });
    if (parseInt(m.codo)    > 0) rows.push({ label: 'CO-DO × ' + m.codo,      val: formatEur(c.codoPrix) });
    if (parseInt(m.clavier) > 0) rows.push({ label: 'Clavier × ' + m.clavier, val: formatEur(c.clavPrix) });
    if (parseInt(m.se)      > 0) rows.push({ label: 'SE × ' + m.se,           val: formatEur(c.sePrix) });
    if (parseInt(m.gsm)     > 0) rows.push({ label: 'GSM × ' + m.gsm,         val: formatEur(c.gsmPrix) });
    if (parseInt(m.campaw)  > 0) rows.push({ label: 'CAM+PAW × ' + m.campaw,  val: formatEur(c.campawPrix) });
    if (parseInt(m.cam)     > 0) rows.push({ label: 'CAM × ' + m.cam,         val: formatEur(c.camPrix) });
    if (c.km > 0) {
      if (TYPES_INSTALLATION.includes(m.mission) && c.km <= 20) {
        rows.push({ label: 'Kilométrage (' + c.km + ' km — franchise)', val: '0,00 €' });
      } else if (c.kmFactures > 0) {
        rows.push({ label: 'Kilométrage (' + c.kmFactures + ' km × 0,34 €)', val: formatEur(c.kmPrix) });
      }
    }
    if (type === 'IAN' && m.ianRaison) {
      rows.push({ label: '🚫 Annulation', val: escapeHtml(m.ianRaison) });
    }

    const rowsHTML = rows.map(r => `
      <div class="mission-row">
        <span class="mission-row-label">${r.label}</span>
        <span class="mission-row-value">${r.val}</span>
      </div>
    `).join('');

    return `
      <div class="mission-card">
        <div class="mission-header">
          <span class="mission-type-badge">🔐 ${m.mission}</span>
          <span class="mission-numero">${formatDate(m.date).split(' ').slice(0,2).join(' ')}${m.numero ? ' — ' + m.numero : ''}</span>
        </div>
        <div class="mission-rows">${rowsHTML}</div>
        <div class="mission-total-row">
          <span class="mission-total-label">Total mission</span>
          <span class="mission-total-value">${formatEur(c.total)}</span>
        </div>
        <button class="btn-edit-mission" data-id="${m.id}">✏️ Modifier cette mission</button>
      </div>
    `;
  }).join('');

  list.querySelectorAll('.btn-edit-mission').forEach(btn => {
    btn.addEventListener('click', () => {
      currentDay = null; // pas de retour jour
      openEditMission(btn.dataset.id);
    });
  });
}

/**
 * Échappe le HTML pour éviter les injections.
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

/* ==================== MODALS ==================== */

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

/**
 * Ouvre le sélecteur de dates pour le PDF journalier multi-dates.
 * Liste uniquement les jours du mois courant ayant des missions.
 */
function openDatePicker() {
  const missions = getMissionsOfMonth(currentYear, currentMonth);
  const byDay = {};
  missions.forEach(m => {
    if (!byDay[m.date]) byDay[m.date] = [];
    byDay[m.date].push(m);
  });

  const sortedDays = Object.keys(byDay).sort((a, b) => b.localeCompare(a));
  const list = document.getElementById('date-picker-list');

  if (sortedDays.length === 0) {
    showToast('Aucune journée ce mois-ci', 'error');
    return;
  }

  list.innerHTML = sortedDays.map(date => {
    const dayMs = byDay[date];
    const caJour = dayMs.reduce((s, m) => s + calculerMission(m).total, 0);
    const count  = dayMs.length;
    return `
      <div class="date-picker-item" data-date="${date}" role="checkbox" tabindex="0" aria-checked="false">
        <div class="date-picker-checkbox">✓</div>
        <div class="date-picker-info">
          <span class="date-picker-date">${formatDate(date)}</span>
          <span class="date-picker-missions">${count} mission${count > 1 ? 's' : ''}</span>
        </div>
        <span class="date-picker-ca">${formatEur(caJour)}</span>
      </div>
    `;
  }).join('');

  // Toggle sélection
  list.querySelectorAll('.date-picker-item').forEach(el => {
    const toggle = () => {
      el.classList.toggle('selected');
      el.setAttribute('aria-checked', el.classList.contains('selected'));
    };
    el.addEventListener('click', toggle);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') toggle(); });
  });

  openModal('modal-date-picker');
}

/* ==================== EXPOSITION GLOBALE ==================== */
// Fonctions accessibles depuis pdf.js
window.RECALARMZ = {
  getMissionsOfMonth,
  getMissionsOfDay,
  calculerMission,
  formatEur,
  formatDate,
  getMonthName,
  currentYear:  () => currentYear,
  currentMonth: () => currentMonth,
  currentType:  () => currentType,
  showToast,
  TYPES_INSTALLATION,
  TYPE_LABELS,
};
