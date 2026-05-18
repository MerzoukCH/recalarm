/* ============================================================
   RECALARMZ — pdf.js
   Génération PDF propre : mensuel (synthèse) + journalier multi-dates
   ============================================================ */

/* ---- Palette PDF ---- */
const C = {
  deep:   [45,  27,  78],
  purple: [123, 44, 191],
  pink:   [208,  0,  95],
  orange: [255, 123,  0],
  yellow: [255, 183,  0],
  cream:  [255, 236, 209],
  white:  [255, 255, 255],
  rowAlt: [242, 237, 252],
  text:   [30,  15,  55],
  muted:  [120, 100, 160],
};

/* ============================================================
   SAUVEGARDE PDF — Téléchargement direct mobile
   Stratégie :
   1. Génère un Blob URL
   2. Tente le téléchargement via <a download> (Android + desktop)
   3. Sur iOS Safari (pas de support <a download>), ouvre une
      visionneuse in-app dans une modale plein écran
   ============================================================ */
function savePDF(doc, filename) {
  const R        = window.RECALARMZ;
  const pdfBlob  = doc.output('blob');
  const blobUrl  = URL.createObjectURL(pdfBlob);

  /* --- Détection iOS --- */
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

  if (isIOS) {
    /* iOS Safari : <a download> ne fonctionne pas.
       On ouvre la visionneuse in-app avec un <iframe> + bouton partage. */
    showPDFViewer(blobUrl, filename);
  } else {
    /* Android / Desktop : téléchargement direct via lien invisible */
    const a = document.createElement('a');
    a.href     = blobUrl;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    }, 2000);
  }
}

/* ============================================================
   VISIONNEUSE IN-APP (iOS)
   Crée une modale plein écran avec iframe PDF + bouton de partage
   ============================================================ */
function showPDFViewer(blobUrl, filename) {
  /* Supprimer une éventuelle visionneuse précédente */
  const existing = document.getElementById('pdf-viewer-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'pdf-viewer-overlay';
  overlay.innerHTML = `
    <div class="pdf-viewer-modal">
      <div class="pdf-viewer-header">
        <span class="pdf-viewer-title">${filename}</span>
        <div class="pdf-viewer-actions">
          <a class="pdf-viewer-share-btn" href="${blobUrl}" target="_blank" rel="noopener">
            <span>⬆</span> Ouvrir / Partager
          </a>
          <button class="pdf-viewer-close" id="pdf-viewer-close">✕</button>
        </div>
      </div>
      <iframe class="pdf-viewer-frame" src="${blobUrl}" type="application/pdf"></iframe>
      <p class="pdf-viewer-hint">
        Appuyez sur <strong>⬆ Ouvrir / Partager</strong> puis "Enregistrer dans Fichiers" pour sauvegarder le PDF.
      </p>
    </div>
  `;

  /* Styles inline pour la visionneuse (autonome, sans dépendance CSS externe) */
  const style = document.createElement('style');
  style.textContent = `
    #pdf-viewer-overlay {
      position: fixed;
      inset: 0;
      z-index: 9000;
      background: rgba(20,10,40,0.92);
      display: flex;
      align-items: flex-end;
      animation: pdfOverlayIn 0.3s ease forwards;
    }
    @keyframes pdfOverlayIn {
      from { opacity: 0; }
      to   { opacity: 1; }
    }
    .pdf-viewer-modal {
      width: 100%;
      height: 92vh;
      background: #1a0e30;
      border-radius: 20px 20px 0 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: pdfSlideIn 0.4s cubic-bezier(0.34,1.2,0.64,1) forwards;
    }
    @keyframes pdfSlideIn {
      from { transform: translateY(100%); }
      to   { transform: translateY(0); }
    }
    .pdf-viewer-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px 12px;
      background: #2D1B4E;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      gap: 10px;
      flex-shrink: 0;
    }
    .pdf-viewer-title {
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 600;
      color: #FFECD1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
    }
    .pdf-viewer-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .pdf-viewer-share-btn {
      display: flex;
      align-items: center;
      gap: 5px;
      background: linear-gradient(135deg, #7B2CBF, #D0005F);
      color: #fff;
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 700;
      padding: 8px 14px;
      border-radius: 20px;
      text-decoration: none;
      white-space: nowrap;
    }
    .pdf-viewer-close {
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.15);
      color: #FFECD1;
      font-size: 14px;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .pdf-viewer-frame {
      flex: 1;
      width: 100%;
      border: none;
      background: #fff;
    }
    .pdf-viewer-hint {
      font-family: 'Inter', sans-serif;
      font-size: 11px;
      color: rgba(255,236,209,0.5);
      text-align: center;
      padding: 10px 16px 14px;
      flex-shrink: 0;
      background: #1a0e30;
      line-height: 1.5;
    }
    .pdf-viewer-hint strong { color: rgba(255,183,0,0.8); }
  `;

  document.head.appendChild(style);
  document.body.appendChild(overlay);

  /* Fermeture */
  document.getElementById('pdf-viewer-close').addEventListener('click', () => {
    overlay.remove();
    style.remove();
    URL.revokeObjectURL(blobUrl);
  });
}

/* ============================================================
   UTILITAIRES INTERNES
   ============================================================ */

function newDoc() {
  const { jsPDF } = window.jspdf;
  return new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
}

function pw(doc) { return doc.internal.pageSize.getWidth(); }
function ph(doc) { return doc.internal.pageSize.getHeight(); }

function drawHeader(doc, titleRight, subtitleRight) {
  const W = pw(doc);
  doc.setFillColor(...C.deep);
  doc.rect(0, 0, W, 32, 'F');
  doc.setFillColor(...C.orange);
  doc.rect(0, 32, W, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...C.yellow);
  doc.text('RECALARMZ', 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C.cream);
  doc.text('Installation et Entretien Systemes d\'Alarme', 14, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...C.yellow);
  doc.text(titleRight, W - 14, 13, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...C.cream);
  doc.text(subtitleRight, W - 14, 21, { align: 'right' });
  doc.setFontSize(7);
  doc.setTextColor(...C.muted);
  const now = new Date().toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
  doc.text('Genere le ' + now, W - 14, 29, { align: 'right' });
  return 42;
}

function drawFooters(doc) {
  const W = pw(doc);
  const H = ph(doc);
  const total = doc.internal.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFillColor(...C.deep);
    doc.rect(0, H - 10, W, 10, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...C.muted);
    doc.text('RECALARMZ', 14, H - 3.5);
    doc.text('Page ' + i + ' / ' + total, W - 14, H - 3.5, { align: 'right' });
  }
}

function checkPageBreak(doc, y, needed) {
  if (y + needed > ph(doc) - 16) {
    doc.addPage();
    return 20;
  }
  return y;
}

function sectionTitle(doc, text, y) {
  const W = pw(doc);
  doc.setFillColor(...C.purple);
  doc.roundedRect(14, y, W - 28, 8, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.white);
  doc.text(text, 17, y + 5.5);
  return y + 12;
}

/* ============================================================
   PDF MENSUEL — Synthèse uniquement
   ============================================================ */
function generatePDFMensuel(year, month, missions) {
  const R = window.RECALARMZ;
  if (!window.jspdf) { R.showToast('jsPDF non disponible', 'error'); return; }

  const doc  = newDoc();
  const W    = pw(doc);
  const mLbl = R.getMonthName(year, month);
  const mTit = mLbl.charAt(0).toUpperCase() + mLbl.slice(1);

  let y = drawHeader(doc, 'Rapport Mensuel', mTit);

  /* --- 1. Récapitulatif journalier --- */
  y = sectionTitle(doc, 'Recapitulatif par journee', y);

  const byDay = {};
  missions.forEach(m => {
    if (!byDay[m.date]) byDay[m.date] = [];
    byDay[m.date].push(m);
  });
  const sortedDays = Object.keys(byDay).sort();

  const summaryBody = sortedDays.map(date => {
    const ms   = byDay[date];
    const ca   = ms.reduce((s, m) => s + R.calculerMission(m).total, 0);
    const types = [...new Set(ms.map(m => m.mission))].join(', ');
    return [R.formatDate(date), ms.length.toString(), types, R.formatEur(ca)];
  });

  const totalMensuel = missions.reduce((s, m) => s + R.calculerMission(m).total, 0);

  doc.autoTable({
    startY: y,
    head: [['Date', 'Nb', 'Types', 'CA Journalier']],
    body: summaryBody,
    foot: [['', '', 'TOTAL MENSUEL', R.formatEur(totalMensuel)]],
    theme: 'grid',
    headStyles:          { fillColor: C.deep, textColor: C.yellow, fontStyle: 'bold', fontSize: 8 },
    bodyStyles:          { fontSize: 8, textColor: C.text, cellPadding: 3 },
    footStyles:          { fillColor: C.yellow, textColor: C.deep, fontStyle: 'bold', fontSize: 9 },
    alternateRowStyles:  { fillColor: C.rowAlt },
    columnStyles: {
      0: { cellWidth: 44 },
      1: { cellWidth: 12, halign: 'center' },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 38, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
    tableLineColor: C.purple,
    tableLineWidth: 0.1,
  });

  y = doc.lastAutoTable.finalY + 10;

  /* --- 2. Stats par type --- */
  y = checkPageBreak(doc, y, 60);
  y = sectionTitle(doc, 'Statistiques par type de mission', y);

  const TYPES  = ['INST-M','INST-A','INST-P','SAV','RESI','IAN','SAN'];
  const TARIFS = {'INST-M':98,'INST-A':81.76,'INST-P':92.82,'SAV':33.11,'RESI':22.05,'IAN':44.10,'SAN':7.35};
  const stats  = {};
  TYPES.forEach(t => { stats[t] = { count: 0, ca: 0 }; });

  missions.forEach(m => {
    const c = R.calculerMission(m);
    if (stats[m.mission]) { stats[m.mission].count++; stats[m.mission].ca += c.total; }
  });

  const statsBody = TYPES
    .filter(t => stats[t].count > 0)
    .map(t => [t, TARIFS[t].toFixed(2) + ' EUR', stats[t].count.toString(), R.formatEur(stats[t].ca)]);

  if (statsBody.length > 0) {
    doc.autoTable({
      startY: y,
      head: [['Type', 'Tarif unitaire', 'Quantite', 'CA Total']],
      body: statsBody,
      theme: 'grid',
      headStyles:         { fillColor: C.purple, textColor: C.white, fontStyle: 'bold', fontSize: 8 },
      bodyStyles:         { fontSize: 8, textColor: C.text, cellPadding: 3 },
      alternateRowStyles: { fillColor: C.rowAlt },
      columnStyles: {
        0: { cellWidth: 28, fontStyle: 'bold' },
        1: { cellWidth: 38, halign: 'right' },
        2: { cellWidth: 25, halign: 'center' },
        3: { cellWidth: 38, halign: 'right', fontStyle: 'bold' },
      },
      margin: { left: 14, right: 14 },
      tableLineColor: C.purple,
      tableLineWidth: 0.1,
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  /* --- 3. Kilométrage facturé --- */
  y = checkPageBreak(doc, y, 50);
  y = sectionTitle(doc, 'Kilometrage facture (hors franchise)', y);

  let totalKmFact = 0;
  let totalKmEur  = 0;
  missions.forEach(m => {
    const c = R.calculerMission(m);
    totalKmFact += c.kmFactures;
    totalKmEur  += c.kmPrix;
  });

  const kmDetailBody = sortedDays
    .filter(date => byDay[date].some(m => R.calculerMission(m).kmFactures > 0))
    .map(date => {
      const kmD  = byDay[date].reduce((s, m) => s + R.calculerMission(m).kmFactures, 0);
      const eurD = byDay[date].reduce((s, m) => s + R.calculerMission(m).kmPrix, 0);
      return [R.formatDate(date), kmD + ' km', '0,34 EUR/km', R.formatEur(eurD)];
    });

  const kmBody = kmDetailBody.length > 0
    ? kmDetailBody
    : [['Aucun kilometrage facture ce mois', '', '', '0,00 EUR']];

  doc.autoTable({
    startY: y,
    head: [['Journee', 'Km factures', 'Tarif', 'Montant']],
    body: kmBody,
    foot: [['TOTAL', totalKmFact + ' km', '0,34 EUR/km', R.formatEur(totalKmEur)]],
    theme: 'grid',
    headStyles:         { fillColor: C.deep, textColor: C.orange, fontStyle: 'bold', fontSize: 8 },
    bodyStyles:         { fontSize: 8, textColor: C.text, cellPadding: 3 },
    footStyles:         { fillColor: C.orange, textColor: C.white, fontStyle: 'bold', fontSize: 9 },
    alternateRowStyles: { fillColor: C.rowAlt },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { cellWidth: 24, halign: 'center' },
      2: { cellWidth: 28, halign: 'center' },
      3: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
    tableLineColor: C.orange,
    tableLineWidth: 0.1,
  });

  y = doc.lastAutoTable.finalY + 10;

  /* --- 4. Total mensuel --- */
  y = checkPageBreak(doc, y, 18);
  doc.setFillColor(...C.yellow);
  doc.roundedRect(14, y, W - 28, 13, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...C.deep);
  doc.text('TOTAL CA MENSUEL', 18, y + 8.5);
  doc.text(R.formatEur(totalMensuel), W - 18, y + 8.5, { align: 'right' });

  drawFooters(doc);

  const mStr = year + '-' + String(month + 1).padStart(2, '0');
  const fname = 'RECALARMZ_mensuel_' + mStr + '.pdf';
  savePDF(doc, fname);
  R.showToast('PDF mensuel pret !', 'success');
}

/* ============================================================
   PDF JOURNALIER — Multi-dates, détail complet
   ============================================================ */
function generatePDFJournalierMulti(dates) {
  const R = window.RECALARMZ;
  if (!window.jspdf) { R.showToast('jsPDF non disponible', 'error'); return; }

  const sortedDates = [...dates].sort();
  const isSingle    = sortedDates.length === 1;
  const doc = newDoc();
  const W   = pw(doc);

  const titleRight = isSingle ? 'Rapport Journalier' : 'Rapport Journalier Multi-dates';
  const subRight   = isSingle
    ? R.formatDate(sortedDates[0])
    : sortedDates.length + ' journees';

  let y = drawHeader(doc, titleRight, subRight);
  let grandTotal = 0;

  sortedDates.forEach((date, dateIdx) => {
    const missions = R.getMissionsOfDay(date);
    if (missions.length === 0) return;

    y = checkPageBreak(doc, y, 22);
    y = sectionTitle(doc, R.formatDate(date), y);

    missions.forEach((m, mIdx) => {
      const c = R.calculerMission(m);
      grandTotal += c.total;

      y = checkPageBreak(doc, y, 14);

      // Bandeau mission
      doc.setFillColor(...C.deep);
      doc.roundedRect(14, y, W - 28, 7, 1, 1, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...C.cream);
      const mLabel = 'Mission ' + (mIdx + 1) + '  —  ' + m.mission +
                     (m.numero ? '    Ref : ' + m.numero : '');
      doc.text(mLabel, 17, y + 4.8);
      y += 11;

      // Lignes détail
      const rows = [];
      rows.push(['Mission ' + m.mission, R.formatEur(c.typePrix)]);
      if (parseInt(m.codo)    > 0) rows.push(['CO-DO  x ' + m.codo,       R.formatEur(c.codoPrix)]);
      if (parseInt(m.clavier) > 0) rows.push(['Clavier x ' + m.clavier,   R.formatEur(c.clavPrix)]);
      if (parseInt(m.se)      > 0) rows.push(['SE  x ' + m.se,            R.formatEur(c.sePrix)]);
      if (parseInt(m.gsm)     > 0) rows.push(['GSM x ' + m.gsm,           R.formatEur(c.gsmPrix)]);
      if (parseInt(m.campaw)  > 0) rows.push(['CAM+PAW x ' + m.campaw,    R.formatEur(c.campawPrix)]);
      if (parseInt(m.cam)     > 0) rows.push(['CAM x ' + m.cam,           R.formatEur(c.camPrix)]);

      if (c.km > 0) {
        const isInst = R.TYPES_INSTALLATION.includes(m.mission);
        if (isInst && c.km <= 20) {
          rows.push(['Kilometrage (' + c.km + ' km — franchise 20 km)', '0,00 EUR']);
        } else if (c.kmFactures > 0) {
          rows.push(['Kilometrage (' + c.kmFactures + ' km x 0,34 EUR)', R.formatEur(c.kmPrix)]);
        }
      }

      doc.autoTable({
        startY: y,
        body: rows,
        foot: [['Total mission', R.formatEur(c.total)]],
        theme: 'plain',
        showHead: 'never',
        bodyStyles: {
          fontSize: 8,
          textColor: C.text,
          cellPadding: { top: 2.5, bottom: 2.5, left: 4, right: 4 },
        },
        footStyles: {
          fillColor: C.rowAlt,
          textColor: C.deep,
          fontStyle: 'bold',
          fontSize: 9,
          cellPadding: { top: 3, bottom: 3, left: 4, right: 4 },
        },
        columnStyles: {
          0: { cellWidth: 'auto' },
          1: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
        },
        margin: { left: 18, right: 14 },
        tableLineColor: [220, 210, 240],
        tableLineWidth: 0.1,
      });

      y = doc.lastAutoTable.finalY + 6;
    });

    // CA journalier
    const caJour = missions.reduce((s, m) => s + R.calculerMission(m).total, 0);
    y = checkPageBreak(doc, y, 12);
    doc.setFillColor(...C.orange);
    doc.roundedRect(W - 14 - 72, y, 72, 9, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...C.white);
    doc.text('CA journalier : ' + R.formatEur(caJour), W - 17, y + 6, { align: 'right' });
    y += 16;

    // Saut de page entre journées
    if (dateIdx < sortedDates.length - 1) {
      doc.addPage();
      y = 20;
    }
  });

  /* --- Total général (si multi-dates) --- */
  if (sortedDates.length > 1) {
    y = checkPageBreak(doc, y, 18);
    doc.setFillColor(...C.yellow);
    doc.roundedRect(14, y, W - 28, 13, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...C.deep);
    doc.text('TOTAL GENERAL', 18, y + 8.5);
    doc.text(R.formatEur(grandTotal), W - 18, y + 8.5, { align: 'right' });
  }

  drawFooters(doc);

  const fname = isSingle
    ? 'RECALARMZ_journalier_' + sortedDates[0] + '.pdf'
    : 'RECALARMZ_journalier_' + sortedDates[0] + '_au_' + sortedDates[sortedDates.length - 1] + '.pdf';
  savePDF(doc, fname);
  R.showToast('PDF journalier pret !', 'success');
}

/* ============================================================
   PDF PAR TYPE DE MISSION
   Synthèse CA + liste détaillée des missions du type
   + bloc raisons d'annulation pour IAN
   ============================================================ */
function generatePDFType(type, year, month, missions) {
  const R = window.RECALARMZ;
  if (!window.jspdf) { R.showToast('jsPDF non disponible', 'error'); return; }
  if (!missions || missions.length === 0) {
    R.showToast('Aucune mission ' + type + ' ce mois', 'error');
    return;
  }

  const doc       = newDoc();
  const W         = pw(doc);
  const monthLabel = R.getMonthName(year, month);
  const monthTitle = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);
  const typeLabel  = (R.TYPE_LABELS && R.TYPE_LABELS[type]) ? R.TYPE_LABELS[type] : type;

  let y = drawHeader(doc, 'Synthese — ' + type, monthTitle);

  /* ---- Bandeau type ---- */
  doc.setFillColor(...C.purple);
  doc.roundedRect(14, y, W - 28, 10, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...C.yellow);
  doc.text(type + '  —  ' + typeLabel, 18, y + 7);
  y += 16;

  /* ---- Résumé global ---- */
  const caTotal  = missions.reduce((s, m) => s + R.calculerMission(m).total, 0);
  const kmTotal  = missions.reduce((s, m) => s + R.calculerMission(m).kmFactures, 0);
  const kmEurTot = missions.reduce((s, m) => s + R.calculerMission(m).kmPrix, 0);

  doc.autoTable({
    startY: y,
    body: [
      ['Nombre de missions', missions.length.toString()],
      ['Km factures total',  kmTotal + ' km  (' + R.formatEur(kmEurTot) + ')'],
      ['CA Total ' + type,   R.formatEur(caTotal)],
    ],
    theme: 'plain',
    showHead: 'never',
    bodyStyles: { fontSize: 9, textColor: C.text, cellPadding: 4 },
    alternateRowStyles: { fillColor: C.rowAlt },
    columnStyles: {
      0: { cellWidth: 80, fontStyle: 'bold' },
      1: { cellWidth: 'auto', halign: 'right', fontStyle: 'bold', textColor: C.purple },
    },
    margin: { left: 14, right: 14 },
    tableLineColor: C.purple,
    tableLineWidth: 0.1,
  });

  y = doc.lastAutoTable.finalY + 10;

  /* ---- Bloc IAN : raisons d'annulation ---- */
  if (type === 'IAN') {
    const withRaison = missions.filter(m => m.ianRaison && m.ianRaison.trim());
    if (withRaison.length > 0) {
      y = checkPageBreak(doc, y, 20);
      y = sectionTitle(doc, 'Raisons d\'annulation', y);

      const raisonBody = withRaison.map(m => [
        R.formatDate(m.date),
        m.numero || '-',
        m.ianRaison.trim(),
      ]);

      doc.autoTable({
        startY: y,
        head: [['Date', 'Ref', 'Raison d\'annulation']],
        body: raisonBody,
        theme: 'grid',
        headStyles: { fillColor: C.pink, textColor: C.white, fontStyle: 'bold', fontSize: 8 },
        bodyStyles: { fontSize: 8, textColor: C.text, cellPadding: 3 },
        alternateRowStyles: { fillColor: [255, 235, 245] },
        columnStyles: {
          0: { cellWidth: 38 },
          1: { cellWidth: 28 },
          2: { cellWidth: 'auto' },
        },
        margin: { left: 14, right: 14 },
        tableLineColor: C.pink,
        tableLineWidth: 0.1,
      });
      y = doc.lastAutoTable.finalY + 10;
    }
  }

  /* ---- Détail de chaque mission ---- */
  y = checkPageBreak(doc, y, 20);
  y = sectionTitle(doc, 'Detail des missions', y);

  const sorted = [...missions].sort((a, b) => a.date.localeCompare(b.date));

  sorted.forEach((m, idx) => {
    const c = R.calculerMission(m);

    y = checkPageBreak(doc, y, 14);

    // Bandeau mission
    doc.setFillColor(...C.deep);
    doc.roundedRect(14, y, W - 28, 7, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...C.cream);
    const mLabel = (idx + 1) + '.  ' + R.formatDate(m.date) +
                   (m.numero ? '    Ref : ' + m.numero : '');
    doc.text(mLabel, 17, y + 4.8);
    y += 11;

    // Lignes détail
    const rows = [];
    rows.push(['Mission ' + m.mission, R.formatEur(c.typePrix)]);
    if (parseInt(m.codo)    > 0) rows.push(['CO-DO  x ' + m.codo,       R.formatEur(c.codoPrix)]);
    if (parseInt(m.clavier) > 0) rows.push(['Clavier x ' + m.clavier,   R.formatEur(c.clavPrix)]);
    if (parseInt(m.se)      > 0) rows.push(['SE  x ' + m.se,            R.formatEur(c.sePrix)]);
    if (parseInt(m.gsm)     > 0) rows.push(['GSM x ' + m.gsm,           R.formatEur(c.gsmPrix)]);
    if (parseInt(m.campaw)  > 0) rows.push(['CAM+PAW x ' + m.campaw,    R.formatEur(c.campawPrix)]);
    if (parseInt(m.cam)     > 0) rows.push(['CAM x ' + m.cam,           R.formatEur(c.camPrix)]);

    if (c.km > 0) {
      const isInst = R.TYPES_INSTALLATION.includes(m.mission);
      if (isInst && c.km <= 20) {
        rows.push(['Kilometrage (' + c.km + ' km — franchise 20 km)', '0,00 EUR']);
      } else if (c.kmFactures > 0) {
        rows.push(['Kilometrage (' + c.kmFactures + ' km x 0,34 EUR)', R.formatEur(c.kmPrix)]);
      }
    }

    if (type === 'IAN' && m.ianRaison && m.ianRaison.trim()) {
      rows.push(['Raison annulation : ' + m.ianRaison.trim(), '']);
    }

    doc.autoTable({
      startY: y,
      body: rows,
      foot: [['Total mission', R.formatEur(c.total)]],
      theme: 'plain',
      showHead: 'never',
      bodyStyles: {
        fontSize: 8,
        textColor: C.text,
        cellPadding: { top: 2.5, bottom: 2.5, left: 4, right: 4 },
      },
      footStyles: {
        fillColor: C.rowAlt,
        textColor: C.deep,
        fontStyle: 'bold',
        fontSize: 9,
        cellPadding: { top: 3, bottom: 3, left: 4, right: 4 },
      },
      columnStyles: {
        0: { cellWidth: 'auto' },
        1: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
      },
      margin: { left: 18, right: 14 },
      tableLineColor: [220, 210, 240],
      tableLineWidth: 0.1,
    });

    y = doc.lastAutoTable.finalY + 6;
  });

  /* ---- Total final ---- */
  y = checkPageBreak(doc, y, 18);
  doc.setFillColor(...C.yellow);
  doc.roundedRect(14, y, W - 28, 13, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...C.deep);
  doc.text('TOTAL CA — ' + type, 18, y + 8.5);
  doc.text(R.formatEur(caTotal), W - 18, y + 8.5, { align: 'right' });

  drawFooters(doc);

  const mStr  = year + '-' + String(month + 1).padStart(2, '0');
  const fname = 'RECALARMZ_' + type + '_' + mStr + '.pdf';
  savePDF(doc, fname);
  R.showToast('PDF ' + type + ' pret !', 'success');
}

/* ---- Exposition globale ---- */
window.generatePDFMensuel         = generatePDFMensuel;
window.generatePDFJournalierMulti = generatePDFJournalierMulti;
window.generatePDFJournalier      = (dateISO) => generatePDFJournalierMulti([dateISO]);
window.generatePDFType            = generatePDFType;
