// Widget Grist du document central : édition de Parametres et importation manuelle
'use strict';

// Motif d'échec renvoyé par Grist (colonne absente, droits…), affiché en texte brut
const raison = (e) => (e && e.message ? String(e.message).slice(0, 200) : 'accordez l\'accès complet au widget (panneau de droite).');

const TABLE = 'Parametres';
const MAIL = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,}$/;
const DOMAINE = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const UAI = /^\d{7}[A-Z]$/;
// Délai au-delà duquel une importation sans compte rendu est signalée
const DELAI_S = 45 * 60;

// Contrôle de chaque champ : valeur normalisée, ou undefined si invalide
const liste = (v, re, f = (x) => x) => {
  const t = v.split(',').map((x) => f(x.trim())).filter(Boolean);
  return t.every((x) => re.test(x)) ? t.join(', ') : undefined;
};
const CHAMPS = {
  Code_departement: (v) => { const d = /^\d{1,2}$/.test(v) ? v.padStart(3, '0') : v.toUpperCase(); return /^(\d{3}|02[AB])$/.test(d) ? d : undefined; },
  Prefixe_UAI: (v) => (/^\d{3}$/.test(v) ? v : undefined),
  UAI_exclus: (v) => liste(v, UAI, (x) => x.toUpperCase()),
  Mail_expediteur: (v) => (MAIL.test(v) ? v : undefined),
  Mail_reponse: (v) => (v === '' || MAIL.test(v) ? v : undefined),
  Domaines_mail: (v) => { const r = liste(v, DOMAINE, (x) => x.toLowerCase()); return r ? r : undefined; },
  Url_widget: (v) => (/^https:\/\/[A-Za-z0-9.-]+\/[A-Za-z0-9._\/-]*$/.test(v) ? v : undefined),
  Url_export: (v) => (v === '' || /^https:\/\/[A-Za-z0-9.-]+\/[A-Za-z0-9._\/-]*$/.test(v) ? v : undefined),
  Date_observation: (v) => { if (v === '') return null; const s = Date.parse(v + 'T00:00:00Z') / 1000; return Number.isFinite(s) ? s : undefined; },
};

// Message d'erreur propre à chaque champ
const ERREURS = {
  Code_departement: 'Saisissez 3 caractères : 082, 02A ou 02B par exemple.',
  Prefixe_UAI: 'Saisissez 3 chiffres.',
  UAI_exclus: 'Chaque UAI compte 7 chiffres et une lettre, séparés par des virgules.',
  Mail_expediteur: 'Saisissez une adresse au format nom@domaine.fr.',
  Mail_reponse: 'Saisissez une adresse au format nom@domaine.fr, ou laissez vide.',
  Domaines_mail: 'Saisissez au moins un domaine, exemple : ac-academie.fr.',
  Url_widget: 'Saisissez une adresse commençant par https://.',
  Url_export: 'Saisissez une adresse commençant par https://, ou laissez vide.',
  Date_observation: 'Saisissez une date valide, ou laissez vide.',
};

const $ = (id) => document.getElementById(id);
const form = $('form');
const afficher = (texte, classe) => { $('etat').textContent = texte; $('etat').className = 'etat ' + (classe || ''); };

// Erreur du DSFR sous le champ, annoncée par la zone de messages liée
function signaler(k, message) {
  const champ = form.elements[k];
  champ.closest('.fr-input-group').classList.toggle('fr-input-group--error', !!message);
  champ.classList.toggle('fr-input--error', !!message);
  champ.setAttribute('aria-invalid', String(!!message));
  const p = document.createElement('p');
  p.className = 'fr-message fr-message--error';
  p.textContent = message;
  $('m-' + k).replaceChildren(...(message ? [p] : []));
}
let ligne = null;
let modifie = false;

// Dates reçues décodées (Date) ou en secondes
const sec = (v) => (v instanceof Date ? v.getTime() / 1000 : typeof v === 'number' ? v : null);
const enDate = (s) => new Date(s * 1000).toISOString().slice(0, 10);
const enClair = (s) => new Date(s * 1000).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

function remplir() {
  for (const k of Object.keys(CHAMPS)) {
    const v = ligne[k];
    form.elements[k].value = v === null || v === undefined ? '' : (k === 'Date_observation' ? (sec(v) === null ? '' : enDate(sec(v))) : String(v));
    signaler(k, '');
  }
  modifie = false;
  $('enregistrer').disabled = true;
  $('annuler').disabled = true;
}

function afficherImport() {
  const e = ligne.Import_etat || '';
  const d = sec(ligne.Import_date);
  const attente = (e === 'Demandé' || e === 'En cours') && d && Date.now() / 1000 - d > DELAI_S;
  $('import-etat').textContent = e ? `${e}${d ? ' le ' + enClair(d) : ''}` : 'aucune depuis la mise en place';
  $('import-bilan').textContent = attente ? 'Aucun compte rendu depuis plus de 45 minutes : vérifier le workflow dans n8n.' : (ligne.Import_bilan || '');
  $('import-bilan').className = attente || e === 'Erreur' ? 'erreur' : 'mention';
  $('importer').disabled = (e === 'Demandé' || e === 'En cours') && !attente;
}

function recevoir(lignes) {
  if (!lignes || !lignes.length) { afficher('La table Parametres est vide.', 'erreur'); return; }
  ligne = lignes[0];
  if (!modifie) remplir();
  afficherImport();
  if ($('etat').textContent === 'Chargement…') afficher('');
}

async function enregistrer(ev) {
  ev.preventDefault();
  const valeurs = {};
  const fautifs = [];
  for (const [k, controle] of Object.entries(CHAMPS)) {
    const v = controle(form.elements[k].value.trim());
    signaler(k, v === undefined ? ERREURS[k] : '');
    if (v === undefined) fautifs.push(k); else valeurs[k] = v;
  }
  if (fautifs.length) {
    afficher(`${fautifs.length} champ(s) à corriger : voir le message sous chaque champ.`, 'erreur');
    form.elements[fautifs[0]].focus();
    return;
  }
  // Formulaire rafraîchi par onRecords avec les valeurs normalisées
  modifie = false;
  try {
    await grist.docApi.applyUserActions([['UpdateRecord', TABLE, ligne.id, valeurs]]);
    afficher('Réglages enregistrés.', 'ok');
  } catch (e) {
    afficher('Enregistrement impossible : ' + raison(e), 'erreur');
  }
}

// Importation : la case Import_demande déclenche le webhook Grist vers n8n
function confirmation(visible) {
  $('importer').hidden = visible;
  $('confirmation').hidden = !visible;
  // Focus sur la question à l'ouverture, retour au bouton à la fermeture
  (visible ? $('question') : $('importer')).focus();
}

async function importer() {
  confirmation(false);
  try {
    await grist.docApi.applyUserActions([['UpdateRecord', TABLE, ligne.id, {
      Import_demande: true, Import_etat: 'Demandé', Import_date: Math.floor(Date.now() / 1000), Import_bilan: '',
    }]]);
    afficher('Importation demandée : le compte rendu s\'affichera ici (quelques minutes).', 'ok');
  } catch (e) {
    afficher('Demande impossible : ' + raison(e), 'erreur');
  }
}

function demarrer() {
  if (typeof grist === 'undefined') {
    afficher('API Grist indisponible : vérifiez que le réseau autorise grist.numerique.gouv.fr ou docs.getgrist.com.', 'erreur');
    return;
  }
  grist.ready({ requiredAccess: 'full' });
  grist.onRecords(recevoir);
  form.addEventListener('input', () => { modifie = true; $('enregistrer').disabled = false; $('annuler').disabled = false; });
  form.addEventListener('submit', enregistrer);
  $('annuler').addEventListener('click', () => { remplir(); afficher(''); });
  $('importer').addEventListener('click', () => confirmation(true));
  $('renoncer').addEventListener('click', () => confirmation(false));
  $('confirmer').addEventListener('click', importer);
  afficher('Liez ce widget à la table Parametres et accordez-lui l\'accès complet (panneau de droite).');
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
