// Widget Grist du document central : presets de contenu (table Exports), pour le widget des cibles et l'export .xlsx
'use strict';

// Motif d'échec renvoyé par Grist (colonne absente, droits…), affiché en texte brut
const raison = (e) => (e && e.message ? String(e.message).slice(0, 200) : 'accordez l\'accès complet au widget (panneau de droite).');

const TABLE = 'Exports';
const CASES = ['Actif', 'D1', 'D2', 'Medico_social', 'Social', 'Penitentiaire', 'Administratif', 'Public', 'Prive', 'Ouverts', 'Fermes', 'Communes', 'Avec_contacts', 'Contacts_tel', 'Contacts_mail', 'Contacts_sup', 'Sup_tel_circo', 'Sup_mail_circo', 'Sup_mails_directs', 'Sup_mail_gest', 'Sup_mail_cpe', 'GPS'];
// Sous-options de contacts : coche principale, et degré requis pour les contacts supplémentaires
const SOUS = ['Contacts_tel', 'Contacts_mail'];
const SUP = { Sup_tel_circo: 'D1', Sup_mail_circo: 'D1', Sup_mails_directs: 'D1', Sup_mail_gest: 'D2', Sup_mail_cpe: 'D2' };
// Critères d'établissements, sans objet pour un preset Mairies
const ETAB = ['D1', 'D2', 'Medico_social', 'Social', 'Penitentiaire', 'Administratif', 'Public', 'Prive', 'Ouverts', 'Fermes', 'Communes', 'Contacts_sup', ...Object.keys(SUP), 'GPS'];
const HORS = { Medico_social: 'médico-social', Social: 'social', Penitentiaire: 'pénitentiaire', Administratif: 'administratif' };

const $ = (id) => document.getElementById(id);
const form = $('form');
const afficher = (texte, classe) => { $('etat').textContent = texte; $('etat').className = 'etat ' + (classe || ''); };
let lignes = [];
let choisi = null;
let modifie = false;
let aConfirmer = null;
let nbAcces = new Map();

const ligne = () => lignes.find((r) => r.id === choisi);
const refs = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'number') : typeof v === 'number' && v ? [v] : []);
// Table créée chez les cibles, fixée à la création du preset (un renommage ne la change pas)
const nomTable = (libelle) => 'Annuaire_' + (libelle.normalize('NFD').replace(/[^ -~]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'preset');

function contenu(r) {
  const contacts = r.Avec_contacts ? ` ; contacts (${[r.Contacts_tel && 'tél', r.Contacts_mail && 'e-mail'].filter(Boolean).join(', ') || 'tél, e-mail'})` : '';
  if (r.Mairies) return `mairies${contacts}`;
  const t = [r.D1 && '1D', r.D2 && '2D', ...Object.keys(HORS).filter((k) => r[k]).map((k) => HORS[k])].filter(Boolean);
  const s = [r.Public && 'public', r.Prive && 'privé'].filter(Boolean);
  const e = [r.Ouverts && 'ouverts', r.Fermes && 'fermés'].filter(Boolean);
  return `${t.join(', ') || 'rien'} ; ${s.join(', ') || 'aucun secteur'} ; ${e.join(' et ') || 'aucun établissement'}${r.Communes ? ' ; communes sans école' : ''}${contacts}${r.Contacts_sup ? ' ; contacts supplémentaires' : ''}${r.GPS ? ' ; GPS' : ''}`;
}

const statut = (r) => (r.Actif ? 'Actif' : 'Désactivé');

// Deux vues : la liste des presets, ou le formulaire d'un preset (choisi = id, NOUVEAU ou null)
const NOUVEAU = 'nouveau';
const DEFAUTS = { Libelle: '', Actif: true, D1: true, D2: true, Public: true, Prive: true, Ouverts: true, Fermes: true };

function vue() {
  const edition = choisi !== null;
  $('vue-liste').hidden = edition;
  form.hidden = !edition;
}

// Liste reconstruite sans HTML injecté (textContent) ; le nom est un bouton qui ouvre le preset
function lister() {
  const corps = $('liste');
  corps.replaceChildren();
  for (const r of lignes) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fr-link';
    b.dataset.id = String(r.id);
    b.textContent = r.Libelle || '(sans nom)';
    b.addEventListener('click', () => { choisi = r.id; remplir(); afficher(''); $('titre').focus(); });
    th.appendChild(b);
    tr.appendChild(th);
    for (const v of [contenu(r), statut(r), String(nbAcces.get(r.id) || 0)]) {
      const td = document.createElement('td');
      td.textContent = v;
      tr.appendChild(td);
    }
    corps.appendChild(tr);
  }
}

// Erreur du DSFR sous le nom, annoncée par la zone de messages liée
function signaler(message) {
  const champ = form.elements.Libelle;
  champ.closest('.fr-input-group').classList.toggle('fr-input-group--error', !!message);
  champ.classList.toggle('fr-input--error', !!message);
  champ.setAttribute('aria-invalid', String(!!message));
  const p = document.createElement('p');
  p.className = 'fr-message fr-message--error';
  p.textContent = message;
  $('m-Libelle').replaceChildren(...(message ? [p] : []));
}

function remplir() {
  vue();
  confirmer(null);
  const neuf = choisi === NOUVEAU;
  const r = neuf ? DEFAUTS : ligne();
  if (!r) return;
  $('titre').textContent = neuf ? 'Nouveau preset' : (r.Libelle || 'Preset');
  $('enregistrer').textContent = neuf ? 'Créer le preset' : 'Enregistrer';
  form.elements.Libelle.value = r.Libelle || '';
  signaler('');
  for (const k of CASES) form.elements[k].checked = r[k] === true;
  // Preset d'avant les sous-options : téléphone et e-mail
  if (r.Avec_contacts && !r.Contacts_tel && !r.Contacts_mail) for (const k of SOUS) form.elements[k].checked = true;
  form.elements.type.value = r.Mairies === true ? 'mairies' : 'etab';
  basculer();
  $('supprimer').hidden = neuf;
  $('table').textContent = neuf ? 'Table chez les cibles : fixée à la création, d\'après le nom.' : `Table chez les cibles : ${r.Table || nomTable(r.Libelle || '')}`;
  modifie = false;
}

// Sous-options montrées selon le type, les contacts et les degrés cochés
function basculer() {
  const m = form.elements.type.value === 'mairies';
  $('bloc-etab').hidden = m;
  $('bloc-sup').hidden = m;
  $('bloc-gps').hidden = m;
  const coche = (k) => form.elements[k].checked;
  $('sous-contacts').hidden = !coche('Avec_contacts');
  $('sous-sup').hidden = !coche('Contacts_sup');
  $('sup-1d').hidden = !coche('D1');
  $('sup-2d').hidden = !coche('D2');
  $('sup-aucun').hidden = coche('D1') || coche('D2');
}

// Retour à la liste, focus sur le preset quitté (ou sur « Nouveau preset »)
function retour() {
  const quitte = choisi;
  choisi = null;
  modifie = false;
  confirmer(null);
  vue();
  lister();
  (document.querySelector(`#liste button[data-id="${Number(quitte)}"]`) || $('nouveau')).focus();
}

async function compterAcces() {
  try {
    const t = await grist.docApi.fetchTable('Cibles');
    nbAcces = new Map();
    for (const v of t.Preset || []) for (const id of refs(v)) nbAcces.set(id, (nbAcces.get(id) || 0) + 1);
  } catch (e) { nbAcces = new Map(); }
}

// Table lue en entier : onRecords ne transmet que les colonnes affichées dans la vue
async function recevoir() {
  let t;
  try { t = await grist.docApi.fetchTable(TABLE); } catch (e) { afficher('Lecture impossible : ' + raison(e), 'erreur'); return; }
  await compterAcces();
  const cles = Object.keys(t);
  lignes = (t.id || []).map((_, i) => Object.fromEntries(cles.map((k) => [k, t[k][i]]))).sort((a, b) => String(a.Libelle || '').localeCompare(String(b.Libelle || ''), 'fr'));
  if (typeof choisi === 'number' && !ligne()) choisi = null;
  if (!modifie) remplir();
  vue();
  lister();
  $('nouveau').disabled = false;
  if ($('etat').textContent === 'Chargement…' || $('etat').textContent.startsWith('Liez')) {
    afficher(lignes.length ? '' : 'Aucun preset.');
  }
}

async function agir(actions, ok) {
  try {
    const res = await grist.docApi.applyUserActions(actions);
    if (ok) afficher(ok, 'ok');
    return res;
  } catch (e) {
    afficher('Action impossible : ' + raison(e), 'erreur');
    return null;
  }
}

// Validation : crée la ligne (nouveau preset) ou l'enregistre ; rien n'est écrit avant
async function enregistrer(ev) {
  ev.preventDefault();
  const libelle = form.elements.Libelle.value.trim().replace(/\s+/g, ' ');
  const ok = libelle.length > 0 && libelle.length <= 100;
  signaler(ok ? '' : 'Indiquez le nom du preset (100 caractères au plus).');
  if (!ok) { afficher('Nom du preset à corriger.', 'erreur'); form.elements.Libelle.focus(); return; }
  const valeurs = { Libelle: libelle };
  for (const k of CASES) valeurs[k] = form.elements[k].checked;
  valeurs.Mairies = form.elements.type.value === 'mairies';
  if (valeurs.Mairies) for (const k of ETAB) valeurs[k] = false;
  // Sous-options masquées : jamais enregistrées
  for (const k of SOUS) valeurs[k] = valeurs[k] && valeurs.Avec_contacts;
  for (const [k, degre] of Object.entries(SUP)) valeurs[k] = valeurs[k] && valeurs.Contacts_sup && valeurs[degre];
  if (valeurs.Avec_contacts && !SOUS.some((k) => valeurs[k])) { afficher('Contacts : cochez Tél ou E-mail.', 'erreur'); form.elements.Contacts_tel.focus(); return; }
  if (valeurs.Contacts_sup && !Object.keys(SUP).some((k) => valeurs[k])) { afficher('Contacts supplémentaires : cochez au moins un contact, ou décochez l\'option.', 'erreur'); form.elements.Contacts_sup.focus(); return; }
  if (!valeurs.Mairies && !valeurs.Ouverts && !valeurs.Fermes && !valeurs.Communes) { afficher('Cochez Ouverts, Fermés ou Communes sans école.', 'erreur'); form.elements.Ouverts.focus(); return; }
  if (choisi === NOUVEAU || !ligne().Table) valeurs.Table = nomTable(libelle);
  if (choisi === NOUVEAU) {
    const res = await agir([['AddRecord', TABLE, null, valeurs]], 'Preset créé.');
    if (res) { await recevoir(); retour(); }
    return;
  }
  const res = await agir([['UpdateRecord', TABLE, choisi, valeurs]], 'Preset enregistré.');
  if (res) { await recevoir(); retour(); }
}

function nouveau() {
  choisi = NOUVEAU;
  remplir();
  $('titre').focus();
  afficher('Réglez le preset puis cliquez sur « Créer le preset » ; sans validation, rien n\'est ajouté.');
}

// Actions sensibles : confirmation dans la page (pas de boîte de dialogue)
function confirmer(action, question) {
  const ouvert = !$('confirmation').hidden;
  aConfirmer = action;
  $('confirmation').hidden = !action;
  $('question').textContent = question || '';
  // Focus sur la question à l'ouverture, retour au bouton à la fermeture
  if (action) $('question').focus(); else if (ouvert && !form.hidden) $('supprimer').focus();
}

function demarrer() {
  if (typeof grist === 'undefined') {
    afficher('API Grist indisponible : vérifiez que le réseau autorise grist.numerique.gouv.fr ou docs.getgrist.com.', 'erreur');
    return;
  }
  grist.ready({ requiredAccess: 'full' });
  grist.onRecords(recevoir);
  form.addEventListener('input', () => { modifie = true; });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'Avec_contacts' && e.target.checked) for (const k of SOUS) form.elements[k].checked = true;
    basculer();
  });
  form.addEventListener('submit', enregistrer);
  $('annuler').addEventListener('click', () => { retour(); afficher(''); });
  $('nouveau').addEventListener('click', nouveau);
  $('supprimer').addEventListener('click', () => confirmer(
    async () => { if (await agir([['RemoveRecord', TABLE, choisi]], 'Preset supprimé.')) { await recevoir(); retour(); } },
    `Supprimer ce preset ? Ses ${nbAcces.get(choisi) || 0} accès ne fonctionneront plus.`));
  $('oui').addEventListener('click', () => { const a = aConfirmer; confirmer(null); if (a) a(); });
  $('non').addEventListener('click', () => confirmer(null));
  afficher('Liez ce widget à la table Exports et accordez-lui l\'accès complet (panneau de droite).');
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
