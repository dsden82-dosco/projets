// Widget Grist : récupère l'annuaire central et met à jour la table locale
'use strict';

const WEBHOOK = 'https://n8n.incubateur.education.gouv.fr/webhook/82695490-02b3-4912-be38-16f0ba38ed23';
// Une table par preset de l'accès, nommée par n8n (« Annuaire_<preset> »)
const TABLE_RE = /^[A-Za-z][A-Za-z0-9_]{0,70}$/;
// Colonnes de la table locale, dans l'ordre : [id local, colonne source, type, libellé, droit requis]
const COLONNES = [
  ['Degre', 'Degre', 'Text'], ['Type_etab', 'Type_etab', 'Text'], ['Secteur', 'Secteur', 'Text'],
  ['Contrat_prive', 'Contrat_prive', 'Text'], ['Etat', 'Etat', 'Text'], ['Commune', 'Commune', 'Text'],
  ['UAI', 'UAI', 'Text'], ['Sigle', 'Sigle', 'Text'], ['Denomination_complementaire', 'Denomination_complementaire', 'Text', 'Dénomination complémentaire'], ['Nom', 'Nom', 'Text'],
  ['Nom_court', 'Nom_court', 'Text', 'Nom court'], ['Nom_court_commune', 'Nom_court_commune', 'Text', 'Nom court (avec commune)'],
  ['Nom_concatene', 'Nom_concatene', 'Text'],
  ['Circonscription', 'Circonscription', 'Text'], ['Circonscription_UAI', 'Circonscription_UAI', 'Text'],
  ['Dispositifs', 'Dispositifs', 'Text'], ['Code_postal', 'Code_postal', 'Text'], ['Code_INSEE', 'Code_INSEE', 'Text'],
  ['Adresse', 'Adresse', 'Text'], ['Telephone', 'Tel_API', 'Text', 'Téléphone', 'tel'],
  ['Email_etab', 'Mail_API', 'Text', 'Email établ', 'mail'], ['Email_gest', 'Contact_mail_gest', 'Text', 'Email_gest', 'gest'],
  // Contacts supplémentaires : colonnes créées seulement si le preset les prévoit
  ['Tel_circo', 'Tel_circo', 'Text', 'Tél circo', 'tel_circo'], ['Email_circo', 'Mail_circo', 'Text', 'Email circo', 'mail_circo'],
  ['Email_IEN', 'Mail_IEN', 'Text', 'Email IEN', 'directs'], ['Email_CPC_num', 'Mail_CPC_num', 'Text', 'Email CPC num', 'directs'],
  ['Email_secr_circo', 'Mail_secretaire_circo', 'Text', 'Email Secr. Circo', 'directs'],
  ['Email_CPE', 'Mail_CPE', 'Text', 'Email_CPE', 'cpe'],
  ['Date_ouverture', 'Date_ouverture', 'Date'], ['Date_fermeture', 'Date_fermeture', 'Date'], ['Date_maj', 'Date_maj', 'Date'],
  ['Latitude', 'Latitude', 'Numeric', '', 'gps'], ['Longitude', 'Longitude', 'Numeric', '', 'gps'], ['Commentaire', 'Commentaire', 'Text'],
];
// Colonnes renommées [ancien identifiant, nouveau] ; même identifiant : seul le libellé a changé
const ANCIENS = [['Patronyme', 'Denomination_complementaire'], ['Email_VieSco', 'Email_CPE'], ['Email_gest', 'Email_gest']];
const ANCIEN_LIBELLE = { Email_gest: 'Email gest' };
// Colonnes d'une table de mairies (preset « Mairies »), clé « M » + code INSEE
const COLONNES_MAIRIES = [
  ['Code_INSEE', 'code_insee', 'Text', 'Code INSEE'], ['Commune', 'commune', 'Text'], ['Lieu', 'lieu', 'Text'],
  ['Adresse_postale', 'adresse_postale', 'Text', 'Adresse postale'], ['Code_postal', 'code_postal', 'Text', 'Code postal'],
  ['Titre', 'titre', 'Text'], ['Titre_abrege', 'titre_abrege', 'Text', 'Titre abrégé'], ['Titre_complet', 'titre_complet', 'Text', 'Titre complet'],
  ['Prenom', 'prenom', 'Text', 'Prénom'], ['Nom', 'nom', 'Text'], ['Fonction', 'fonction', 'Text'],
  ['Telephone', 'Telephone', 'Text', 'Téléphone', 'tel'], ['Email', 'Mail', 'Text', 'E-mail', 'mail'],
  ['Date_maj', 'Date_maj', 'Date'],
];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
// Clé d'une ligne : UAI, ou « C » + code INSEE pour les communes sans école (UAI générique)
const CLE_RE = /^(\d{7}[A-Z]|C(\d{5}|2[AB]\d{3}))$/;
const COMMUNE = 'Commune sans école';
const cle = (type, uai, insee) => (type === COMMUNE ? 'C' + String(insee ?? '') : String(uai ?? ''));
const LOT = 500;

const etat = document.getElementById('etat');
const bouton = document.getElementById('maj');
const afficher = (texte, classe) => { etat.textContent = texte; etat.className = 'etat ' + (classe || ''); };

// Jeton lu dans l'ancre de l'URL (#t=...), jamais transmis à l'hébergeur du widget
const jeton = (new URLSearchParams(location.hash.slice(1)).get('t') || '').toLowerCase();

// Valeur nettoyée selon le type de colonne
function nettoyer(v, type) {
  if (v === null || v === undefined || v === '') return null;
  if (type === 'Numeric') { const n = Number(v); return Number.isFinite(n) ? n : null; }
  if (type === 'Date') {
    const s = typeof v === 'number' ? v : Date.parse(v) / 1000;
    return Number.isFinite(s) ? Math.floor(s) : null;
  }
  return String(v).slice(0, 500);
}

async function lireAnnuaire() {
  const rep = await fetch(WEBHOOK, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ t: jeton }),
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!rep.ok) {
    // Adresse du gestionnaire renvoyée avec le refus, affichée en texte brut
    let contact = '';
    try { const r = await rep.json(); contact = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}$/.test(String(r.contact || '')) ? r.contact : ''; } catch (e) { contact = ''; }
    throw new Error('Lien invalide ou désactivé. Contactez le gestionnaire de l\'annuaire' + (contact ? ' : ' + contact : '') + '.');
  }
  const data = await rep.json();
  if (!data || !Array.isArray(data.lignes) || !Array.isArray(data.presets)) throw new Error('Réponse inattendue.');
  // Lignes brutes, puis une vue par preset (UAI retenus, contacts permis), filtrage fait par n8n
  const brutes = new Map();
  for (const r of data.lignes) {
    const k = r ? cle(r.Type_etab, r.UAI, r.Code_INSEE) : '';
    if (CLE_RE.test(k)) brutes.set(k, r);
  }
  for (const r of Array.isArray(data.mairies) ? data.mairies : []) {
    const k = r ? 'M' + String(r.code_insee ?? '') : '';
    if (/^M(\d{5}|2[AB]\d{3})$/.test(k)) brutes.set(k, r);
  }
  return data.presets.filter((p) => p && TABLE_RE.test(String(p.table)) && Array.isArray(p.uai)).slice(0, 20).map((p) => {
    const mairies = p.mairies === true;
    const cols = mairies ? COLONNES_MAIRIES : COLONNES;
    const droits = Array.isArray(p.droits) ? p.droits : [];
    const permis = (k) => !k || droits.includes(k);
    const lignes = new Map();
    for (const u of p.uai) {
      const r = brutes.get(u);
      if (r && u.startsWith('M') === mairies) lignes.set(u, Object.fromEntries(cols.map(([id, src, type, , k]) => [id, permis(k) ? nettoyer(r[src], type) : null])));
    }
    return { id: String(p.table), nom: String(p.nom || '').slice(0, 100), droits, mairies, cols, lignes };
  });
}

// Vrai si la colonne porte encore le libellé donné (un libellé choisi par l'utilisateur est conservé)
async function libelleActuel(table, id, libelle) {
  try {
    const t = await grist.docApi.fetchTable('_grist_Tables');
    const c = await grist.docApi.fetchTable('_grist_Tables_column');
    const ref = t.id[t.tableId.indexOf(table)];
    return c.id.some((_, i) => c.parentId[i] === ref && c.colId[i] === id && c.label[i] === libelle);
  } catch (e) { return false; }
}

// Crée la table si demandé, puis les colonnes manquantes, sans toucher aux autres
async function preparerTable(table, droits, tables, cols) {
  // Téléphone et e-mail toujours créés, vides si non prévus
  const attendues = cols.filter((c) => !c[4] || ['tel', 'mail', ...droits].includes(c[4])).map(([id, , type, label]) => [id, type, label]);
  const info = ([id, type, label]) => ({
    type, isFormula: false, label: label || id, untieColIdFromLabel: true,
    ...(type === 'Date' ? { widgetOptions: JSON.stringify({ dateFormat: 'DD/MM/YY', isCustomDateFormat: true }) } : {}),
  });
  if (!tables.includes(table)) {
    await grist.docApi.applyUserActions([['AddTable', table, attendues.map((c) => ({ id: c[0], ...info(c) }))]]);
    return;
  }
  let existantes = Object.keys(await grist.docApi.fetchTable(table));
  // Anciens noms de colonnes : renommées pour garder les références de l'utilisateur
  for (const [avant, apres] of ANCIENS) {
    const col = cols.find((c) => c[0] === apres);
    if (!col || !existantes.includes(avant) || (avant !== apres && existantes.includes(apres))) continue;
    if (avant === apres && !(await libelleActuel(table, avant, ANCIEN_LIBELLE[avant]))) continue;
    await grist.docApi.applyUserActions([
      ...(avant !== apres ? [['RenameColumn', table, avant, apres]] : []),
      ['ModifyColumn', table, apres, { label: col[3], untieColIdFromLabel: true }],
    ]);
    existantes = existantes.map((k) => (k === avant ? apres : k));
  }
  const manquantes = attendues.filter(([id]) => !existantes.includes(id));
  if (manquantes.length) {
    await grist.docApi.applyUserActions(manquantes.map((c) => ['AddColumn', table, c[0], info(c)]));
  }
}

function colonnes(cles, lignes) {
  return Object.fromEntries(cles.map((k) => [k, lignes.map((l) => l[k])]));
}

async function enLots(table, action, ids, lignes, cles) {
  for (let i = 0; i < lignes.length; i += LOT) {
    const tranche = lignes.slice(i, i + LOT);
    const args = action === 'BulkAddRecord'
      ? [action, table, tranche.map(() => null), colonnes(cles, tranche)]
      : [action, table, ids.slice(i, i + LOT), colonnes(cles, tranche)];
    await grist.docApi.applyUserActions([args]);
  }
}

// Met une table à jour d'après l'annuaire reçu ; renvoie le nombre de lignes concernées
async function majTable(t, tables) {
  const source = t.lignes;
  await preparerTable(t.id, t.droits, tables, t.cols);
  const local = await grist.docApi.fetchTable(t.id);
  // Contacts déjà présents mais plus autorisés : vidés
  const cles = t.cols.map((c) => c[0]).filter((k) => k in local);
  const cleLocale = (i) => (t.mairies ? 'M' + String(local.Code_INSEE?.[i] ?? '') : cle(local.Type_etab?.[i], local.UAI?.[i], local.Code_INSEE?.[i]));
  const index = new Map((local.id || []).map((_, i) => [cleLocale(i), i]));
  const gardes = new Set();
  const ajouts = [], majIds = [], majs = [];
  for (const [k, ligne] of source) {
    gardes.add(k);
    const i = index.get(k);
    if (i === undefined) { ajouts.push(ligne); continue; }
    if (cles.some((k) => (local[k][i] ?? null) !== ligne[k])) {
      majIds.push(local.id[i]);
      majs.push(ligne);
    }
  }
  await enLots(t.id, 'BulkAddRecord', [], ajouts, cles);
  await enLots(t.id, 'BulkUpdateRecord', majIds, majs, cles);
  // Lignes sorties du preset (changement d'état ou de réglage) retirées, sauf réponse vide
  if (source.size) {
    const retraits = (local.id || []).filter((_, i) => !gardes.has(cleLocale(i)));
    for (let i = 0; i < retraits.length; i += LOT) {
      await grist.docApi.applyUserActions([['BulkRemoveRecord', t.id, retraits.slice(i, i + LOT)]]);
    }
  }
  return gardes.size;
}

// Boutons « Ajouter » : un par preset, désactivé si sa table existe déjà
function boutons(tables, actif, presets) {
  const zone = document.getElementById('ajouts');
  if (presets) {
    zone.replaceChildren();
    for (const p of presets) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fr-btn fr-btn--sm fr-btn--secondary';
      b.dataset.table = p.id;
      b.textContent = 'Annuaire ' + (p.nom || p.id);
      b.addEventListener('click', () => mettreAJour(p.id));
      zone.appendChild(b);
    }
  }
  for (const b of zone.querySelectorAll('button')) b.disabled = !actif || tables.includes(b.dataset.table);
  bouton.disabled = !actif || ![...zone.querySelectorAll('button')].some((b) => tables.includes(b.dataset.table));
}

// Met à jour les tables présentes, et ajoute celle demandée
async function mettreAJour(ajout) {
  let tables = await grist.docApi.listTables();
  let presets = null;
  boutons(tables, false);
  afficher('Lecture de l\'annuaire…');
  try {
    presets = await lireAnnuaire();
    if (!presets.length) throw new Error('Aucun annuaire n\'est prévu pour ce lien.');
    const cibles = presets.filter((t) => tables.includes(t.id) || t.id === ajout);
    if (!cibles.length) {
      afficher('Choisissez l\'annuaire à ajouter à ce document.');
      return;
    }
    afficher('Mise à jour en cours…');
    const bilan = [];
    for (const t of cibles) bilan.push(`${t.nom} : ${await majTable(t, tables)}`);
    afficher(`Annuaire à jour (${bilan.join(' ; ')} lignes).`, 'ok');
  } catch (e) {
    afficher(e && e.message ? e.message : 'Erreur inattendue.', 'erreur');
  } finally {
    tables = await grist.docApi.listTables();
    boutons(tables, !!presets, presets);
  }
}

// Démarrage : API Grist de l'instance, à défaut celle de getgrist.com
function demarrer() {
  if (typeof grist === 'undefined') {
    afficher('API Grist indisponible : vérifiez que le réseau autorise grist.numerique.gouv.fr ou docs.getgrist.com.', 'erreur');
    return;
  }
  grist.ready({ requiredAccess: 'full' });
  if (!UUID_RE.test(jeton)) {
    afficher('Lien incomplet : recopiez l\'adresse complète reçue par e-mail.', 'erreur');
    return;
  }
  bouton.addEventListener('click', () => mettreAJour());
  afficher('Accordez l\'accès complet au widget (panneau de droite) pour activer la mise à jour.');
  // Mise à jour automatique des tables présentes à l'ouverture, une fois l'accès complet accordé
  grist.docApi.listTables().then(() => mettreAJour(), () => {});
}

if (typeof grist === 'undefined') {
  const s = document.createElement('script');
  s.src = 'https://docs.getgrist.com/grist-plugin-api.js';
  s.onload = demarrer;
  s.onerror = demarrer;
  document.head.appendChild(s);
} else {
  demarrer();
}
