# Annuaire

Annuaire des établissements du département, centralisé dans un document Grist, mis à jour chaque année depuis data.gouv.fr, repris par les autres documents Grist grâce à un widget et téléchargeable en .xlsx par lien personnalisé.

## Contenu

- `grist/structure.json` : création de toutes les tables du document central en un appel ; `grist/donnees-initiales.json` : lignes de `Parametres` et `Dispositifs`.
- `grist/*.csv` : modèles des tables du document central (`Parametres`, `Annuaire`, `Regroupements`, `Relations`, `Dispositifs`, `Exports`, `Cibles`).
- `n8n/maj-annuelle.json` : mise à jour annuelle (1er septembre, 3 h) de `Annuaire` et du rattachement daté des écoles à leur circonscription (`Relations`).
- `widget/` : widget personnalisé Grist installé dans chaque document cible (publié par GitHub Pages).
- `reglages/` : page de réglages du document central (widget lié à `Parametres`) : saisie contrôlée des paramètres et importation manuelle depuis l'API.
- `exports/` : page des presets (widget lié à `Exports`) : contenu servi aux accès, widget comme export.
- `acces/` : second widget de la même page, lié à `Cibles` : accès à l'annuaire (widget, export .xlsx ou les deux).
- `n8n/cloture-relations.json` : clôture automatique du lien précédent quand une relation commence.
- `n8n/flux-cible.json` : fournit au widget d'une cible l'annuaire limité à ses presets, sur présentation de son jeton.
- `n8n/envoi-lien.json` : envoi par e-mail du lien personnel selon l'usage (étapes d'installation du widget, lien .xlsx).
- `n8n/suivi-cibles.json` : relance et désactivation annuelles des accès inactifs.
- `n8n/export-xlsx.json` : lien de téléchargement .xlsx d'un accès, un par preset (`&p=`).

## Sources

API tabulaire data.gouv.fr, sans clé :
- établissements ouverts : ressource `b22f04bf-64a8-495d-b8bb-d84dbc4c7983` (Annuaire de l'éducation) ;
- établissements fermés : ressource `8cc21ef1-911a-46c9-9145-a865f320be48`.

## Mise en place

1. Créer les tables dans la console d'API de Grist (menu du compte > « Console API », connecté avec son compte) :
   - `POST /docs/{docId}/tables` : coller `grist/structure.json` (remplacer `URL_WEBHOOK_EXPORT` par l'URL du webhook `export-xlsx`) ;
   - `POST /docs/{docId}/tables/Parametres/records` puis `.../Dispositifs/records` : coller les blocs de `grist/donnees-initiales.json` ;
   - régler « Afficher la colonne » des références : `UAI` pour `Regroupements.UAI_support`, `Relations.UAI_mere` et `UAI_fille`, `Code` pour `Relations.Regroupement` et `Annuaire.Dispositifs`.

   Tables et colonnes créées (référence ; import CSV possible en secours) :

| Table | Colonnes | Type |
|---|---|---|
| Parametres | `Code_departement`, `Prefixe_UAI`, `Mail_expediteur`, `Mail_reponse`, `Domaines_mail`, `Url_widget`, `UAI_exclus` | Texte |
| Parametres | `Date_observation` | Date (vide : aujourd'hui) |
| Parametres | `Import_demande` | Booléen (coché par la page de réglages) |
| Parametres | `Import_etat` | Choix : Demandé, En cours, Terminé, Erreur |
| Parametres | `Import_date` | Date et heure |
| Parametres | `Import_bilan` | Texte (écrit par n8n) |
| Annuaire | `UAI`, `Code_postal`, `Code_INSEE`, `Circonscription_UAI`, `Tel_API` | Texte |
| Annuaire | `Saisie_mail_IEN`, `Saisie_mail_CPC_num`, `Saisie_mail_secretaire_circo`, `Mail_CPE` | Texte (adresses directes, saisies) |
| Annuaire | `Tel_circo`, `Mail_circo`, `Mail_IEN`, `Mail_CPC_num`, `Mail_secretaire_circo` | Formules : contacts de la circonscription, voir « Adresses directes » |
| Annuaire | `Contacts_caches_ok` (à ajouter) | Formule : voir « Adresses directes » |
| Annuaire | `Degre` | Choix : 1D, 2D, N/A |
| Annuaire | `Type_etab` | Choix : Ecole, Collège, Lycée, Médico-social, Social, Pénitentiaire, Administratif, À classer, Commune sans école |
| Annuaire | `Etat` / `Source` | Choix : Ouvert, Fermé / API, manuelle |
| Annuaire | `Categorie_manuelle` | Booléen |
| Annuaire | `Latitude`, `Longitude` | Numérique |
| Annuaire | `UAI_valide` (à ajouter) | Formule : `len($UAI or "") == 8 and $UAI[:7].isdigit() and $UAI[7].isupper()` |
| Annuaire | `Nom_concatene` (à ajouter, libellé « Nom concaténé ») | Formule : voir ci-dessous |
| Annuaire | `Ouvert_obs`, `Circonscription_obs`, `Regroupements_obs` (à ajouter) | Formules : voir « Lecture à une date » |
| Annuaire | `Date_ouverture`, `Date_fermeture`, `Date_maj` | Date (`DD/MM/YY`) |
| Annuaire | `Denomination_complementaire` (« Dénomination complémentaire »), `Sigle`, `Cle_tri` | Formules (voir `grist/structure.json`) |
| Sigles | `Nature`, `Sigle` | Texte |
| Regroupements | `Code`, `Nom`, `MCS_origine` | Texte |
| Regroupements | `Type_regroupement` | Choix : RPI, RPC, RASED |
| Regroupements | `UAI_support` | Référence → Annuaire (afficher `UAI`) |
| Regroupements | `Date_debut`, `Date_fin` | Date |
| Regroupements | `Code_valide` (à ajouter) | Formule : voir « Regroupements » |
| Regroupements | `Actif_obs` (à ajouter) | Formule : voir « Lecture à une date » |
| Relations | `UAI_mere`, `UAI_fille` | Référence → Annuaire (afficher `UAI`) |
| Relations | `Regroupement` | Référence → Regroupements (afficher `Code`) |
| Relations | `Type_relation` | Choix : Circonscription, RPI, RPC, RASED, Rattachement collège, Rattachement lycée, SEGPA, SEP |
| Relations | `Date_debut`, `Date_fin` | Date |
| Relations | `MCS_origine` | Texte |
| Relations | `Relation_valide` (à ajouter) | Formule : voir « Relations » |
| Relations | `Active_obs` (à ajouter) | Formule : voir « Lecture à une date » |
| Dispositifs | `Code`, `Libelle` / `Actif` | Texte / Booléen |
| Annuaire | `Dispositifs` | Référence multiple → Dispositifs (afficher `Code`) |
| Exports | `Actif`, `Avec_contacts`, `Contacts_tel`, `Contacts_mail`, `Contacts_sup`, `Sup_tel_circo`, `Sup_mail_circo`, `Sup_mails_directs`, `Sup_mail_gest`, `Sup_mail_cpe`, `GPS`, `D1`, `D2`, `Medico_social`, `Social`, `Penitentiaire`, `Administratif`, `Public`, `Prive`, `Ouverts`, `Fermes`, `Communes`, `Mairies` | Booléen |
| Exports | `X` | Formule : `$Medico_social or $Social or $Penitentiaire or $Administratif` |
| Cibles | `Actif`, `Envoyer_modele` | Booléen |
| Cibles | `Preset` (libellé « Presets ») | Liste de références → Exports (afficher `Libelle`) |
| Cibles | `Envoi_bilan` | Texte |
| Exports | `Table` | Texte (rempli par la page des presets) |
| Cibles | `Usage` | Choix : Widget, Export xlsx, Les deux |
| Cibles | `Expire_le`, `Dernier_appel`, `Relance_le` | Date |
| Cibles | `Modele_envoye_le` | Date et heure (`DD/MM/YY [à] HH[h]mm`, Europe/Paris) |
| Cibles | `Jeton` | Formule à l'ajout d'une ligne : `UUID()` |
| Cibles | `Lien_export`, `Statut` | Formules : voir « Table Cibles » |

   `Jeton` et `Lien_export` sont en gris. En import CSV : `Exports` avant `Cibles`. En import CSV : `Regroupements` avant `Relations`, `Code` en Texte, lignes d'exemple à supprimer.
2. Renseigner `Parametres` : `Code_departement` sur 3 caractères (ex. `082`, `02A`) ; `Prefixe_UAI`, 3 premiers chiffres des UAI du département (ex. `082`, `620` pour la Corse-du-Sud, `720` pour la Haute-Corse) ; adresse d'expédition et adresse de réponse du gestionnaire (fonctionnelles, la seconde reçoit aussi le bilan annuel) ; domaines de messagerie autorisés, séparés par des virgules ; adresse publique du widget ; adresse du webhook `export-xlsx` (`Url_export`, base des liens d'export) ; `Date_observation` vide, sauf pour consulter le réseau à une autre date.
3. Dans les paramètres du document, créer un webhook Grist : table `Cibles`, événements `add` et `update`, colonne de déclenchement `Envoyer_modele`, URL du webhook du workflow `envoi-lien`. Créer un webhook pour l'importation manuelle : table `Parametres`, événement `update`, colonne de déclenchement `Import_demande`, URL du webhook « Webhook Grist Parametres » du workflow `maj-annuelle`. Créer un autre webhook : table `Relations`, événements `add` et `update`, sans colonne de déclenchement, URL du webhook du workflow `cloture-relations`.
4. Importer les workflows dans n8n, choisir les identifiants Grist : deux comptes de service réservés à ce document, `GRIST · Annuaire · Lecture` (Lecteur) pour les lectures et `GRIST · Annuaire · Écriture` (Éditeur) pour les écritures ; un autre document central a ses propres comptes, remplacer `ID_DOCUMENT_CENTRAL` par l'identifiant du document central et les chemins des webhooks par des UUID. Reporter le chemin du webhook `flux-cible` dans `widget/widget.js` et l'origine de publication du widget dans l'option CORS de ce webhook.


### Page de réglages

Ajouter une page avec un widget personnalisé, URL `<racine GitHub Pages>/Annuaire/reglages/`, lié à la table `Parametres`, accès complet. La page affiche les paramètres par rubrique, les contrôle avant enregistrement (format du code département, des adresses, des UAI, des domaines, de l'URL) et donne l'état de la dernière importation.

Le bouton « Importation manuelle depuis l'API » (avec confirmation) coche `Import_demande` ; le webhook Grist déclenche `maj-annuelle`, qui relit la demande dans Grist, la décoche (« En cours »), puis écrit « Terminé » et un bilan, ou « Erreur » et le message. L'importation automatique du 1er septembre écrit le même compte rendu. Sans compte rendu après 45 minutes, la page le signale.

### Formule `Nom_concatene`

Format « COMMUNE - Sigle Patronyme - UAI », par exemple « MONTAUBAN - E.M.PU Françoise Dolto - 0820224Y », « MONTAUBAN - IEN Montauban - 0820037V » ou « LÉOJAC - E.P.PU - 0820157A » sans patronyme. Sans patronyme reconnu, le sigle est suivi du `Nom` complet. Pas de commune pour le type Administratif. `Nom_court` (« Nom court ») : « Sigle Patronyme », par exemple « E.M.PU Françoise Dolto » ; `Nom_court_commune` (« Nom court (avec commune) ») : « E.M.PU Françoise Dolto (MONTAUBAN) », ou « Sigle COMMUNE » sans patronyme. `Nom_concatene` et `Circonscription` s'appuient sur `Nom_court`.

```python
import re, unicodedata
nom = ($Nom or "").strip()
cle = unicodedata.normalize("NFKD", nom).encode("ascii", "ignore").decode().lower()
sp = "PR" if ($Secteur or "").lower().startswith("priv") else "PU"
regles = [
  (r"ecole maternelle", "E.M." + sp),
  (r"ecole elementaire", "E.E." + sp),
  (r"ecole primaire", "E.P." + sp),
  (r"lycee professionnel", "LP"),
  (r"lycee polyvalent", "LPO"),
  (r"lycee( general et technologique| general| technologique)?", "LYC"),
  (r"college", "CLG"),
]
sigle = ""
if len(cle) == len(nom):
  for motif, s in regles:
    m = re.match(motif + r"( publique?| privee?)?\b", cle)
    if m:
      sigle, nom = s, nom[m.end():].strip(" -")
      break
milieu = " ".join(x for x in [sigle, nom] if x)
texte = " - ".join(x for x in [($Commune or "").strip().upper(), milieu] if x)
return "%s (%s)" % (texte, $UAI) if texte and $UAI else texte or $UAI or ""
```

## Table Annuaire

Ordre d'affichage : trier la vue sur `Cle_tri` (masquée) = degré (1D, 2D, N/A), secteur (public, privé, vide), type (école, collège, lycée, médico-social, pénitentiaire, social, administratif), commune, patronyme, sigle, UAI. Le widget et l'export suivent le même ordre.

- `Commune` : nom officiel du COG (API Découpage administratif, d'après `Code_INSEE`), en capitales accentuées.
- `Tel_API` et `Mairies.Telephone` : au format « 05 00 00 00 00 », dès l'importation et dans tout ce qui est servi.
- `Denomination_complementaire` (formule) : nom propre extrait de `Nom` ; `Sigle` (formule) : d'après `Nature`, table `Sigles` (à compléter si une nature n'a pas de sigle). Écoles : E.P. (ou E.P.A.) si `Classes_maternelles` et `Classes_elementaires` (colonnes de l'API) sont cochées, d'après « École primaire » dans `Nom` à défaut ; suffixe collé PU ou PR pour E.M., E.E., E.P. (pas pour les écoles d'application). 2D privé : « PR » après le sigle (CLG PR, LP PR…). Privé hors contrat : « HC » en plus.
- Dates au format JJ/MM/AA (`DD/MM/YY`) dans toutes les colonnes Date.

Une ligne par UAI (format `0000000A` ; les lignes sans UAI valide sont ignorées par les workflows).

- `Source = API` : ligne mise à jour automatiquement.
- `Source = manuelle` : établissement absent de l'API (circonscriptions du 2d degré, services de la DSDEN, SESSAD, CMPP…), jamais modifié par les workflows.
- `Contact_mail_gest` : saisi à la main, jamais écrasé. Adresse fonctionnelle uniquement.
- Adresses directes, saisies à la main et jamais écrasées : `Saisie_mail_IEN`, `Saisie_mail_CPC_num`, `Saisie_mail_secretaire_circo` (sur la ligne de la circonscription), `Mail_CPE` (établissements du 2d degré). Servies selon le preset. Voir « Adresses directes ».
- `Dispositifs` : saisis à la main (REP, REP+, UPE2A, ULIS, DAR, UEEA, UEMA, moins de 3 ans…), choisis parmi la table `Dispositifs` que l'on complète librement ; jamais écrasés et transmis aux cibles sous forme de codes séparés par des virgules.
- `Commentaire` : annotation saisie à la main (Texte), jamais écrasée, transmise aux cibles par le widget et l'export .xlsx : rien de confidentiel.
- `Degre` et `Type_etab` sont calculés automatiquement ; cocher `Categorie_manuelle` pour conserver une correction.
- Circonscriptions du 1er degré : la mise à jour crée leur ligne d'après les écoles (`Nature = CIRCONSCRIPTION`, type Administratif) ; une circonscription qui n'a plus d'école passe à `Etat = Fermé` (date du passage, à corriger au besoin). Une circonscription déjà fermée avant la mise en service (ex. `0820903L`) se saisit à la main (`Source = manuelle`, `Etat = Fermé`, `Date_fermeture`).
- Communes sans école : chaque commune du département sans école publique du 1er degré ouverte a une ligne (`UAI` générique = code département + `00000`, `Degre = N/A`, `Type_etab = Commune sans école`, clé `Code_INSEE`, `Nom` = « Commune sans école », `Commune` et `Code_postal` renseignés, `Nom_concatene` sans UAI), créée par la mise à jour d'après la liste des communes ; elle passe à `Etat = Fermé` si une école publique y ouvre. Servie seulement aux presets qui cochent `Communes` (clé « C » + code INSEE dans le widget).
- `Circonscription_UAI` et `Circonscription` donnent le rattachement actuel ; l'historique est dans `Relations`. `Circonscription` est une formule : le `Nom_court` de la circonscription.
- Fermetures : un établissement déjà présent qui figure dans la liste des fermés passe à `Etat = Fermé` avec sa `Date_fermeture` ; un établissement fermé absent est ajouté (`Etat = Fermé`, sans circonscription), pour l'historique. Aucune ligne n'est supprimée.
- Exclusions : établissements d'enseignement supérieur (natures 400 à 499) et UAI listés dans `Parametres.UAI_exclus` (séparés par des virgules) ne sont ni ajoutés ni mis à jour ; une ligne déjà présente se supprime à la main.

## Mairies

Une ligne par commune du département, pour les publipostages, clé `code_insee` (texte). La mise à jour annuelle l'alimente :
- `adresse_postale` (voie et compléments, lignes séparées, sans code postal ni commune), `code_postal`, `Telephone`, `Mail` : API Annuaire de l'administration (Service-Public), service local de type mairie ;
- `nom`, `prenom`, `titre` (Madame ou Monsieur, d'après le sexe) : Répertoire national des élus, fichier des maires (data.gouv, mis à jour chaque trimestre) ;
- `commune` : nom du COG en capitales accentuées ; `nom_commune` : même nom avec ses minuscules, lu par les formules ; `lieu`, `fonction`, `titre_abrege`, `titre_complet` : formules (« Mairie de / d' / du / des … », « Monsieur le maire »…).

Une ligne `Source = manuelle` n'est jamais modifiée. Une source indisponible ne vide aucun champ. Les noms des maires restent dans Grist : ni dans le dépôt, ni dans les notes.

## Regroupements

Une ligne par RPI, RPC ou RASED, identifié par son code RAMSESE (`Code`), distinct de l'UAI. Le code commence par `Prefixe_UAI` :

| Type | Format | Exemple (082) |
|---|---|---|
| RASED | préfixe + 2 chiffres (5 caractères) | `08206` |
| RPI, RPC | préfixe + 3 chiffres (6 caractères) | `082001` |

Les secteurs et districts scolaires de RAMSESE ne sont pas repris. Un code n'est jamais saisi dans une colonne `UAI` : l'annuaire reste limité aux UAI à 8 caractères. `UAI_support` : école siège, facultative. `Date_debut` et `Date_fin` bornent l'existence du regroupement (fin vide : en cours). `MCS_origine` : référence de la mesure de carte scolaire qui a créé la ligne (vide si saisie manuelle).

Formule de `Code_valide` :

```python
dep = Parametres.lookupOne().Prefixe_UAI or ""
n = {"RASED": 2, "RPI": 3, "RPC": 3}.get($Type_regroupement)
c = $Code or ""
fin_ok = not ($Date_debut and $Date_fin and $Date_fin < $Date_debut)
doublon = len(Regroupements.lookupRecords(Code=$Code)) > 1
return bool(n and len(dep) == 3 and dep.isdigit() and len(c) == 3 + n and c.startswith(dep) and c[3:].isdigit() and fin_ok and not doublon)
```

Contrôle équivalent pour les workflows et pages (JavaScript) : `new RegExp('^' + dep + (type === 'RASED' ? '\\d{2}' : '\\d{3}') + '$')`, où `dep` est `Prefixe_UAI`, après vérification qu'il fait 3 chiffres. Une ligne dont `Code_valide` est faux est ignorée par les workflows.

## Relations

Une ligne par lien, rattachée à l'établissement concerné (`UAI_fille`) :

- RPI, RPC, RASED : `Regroupement` renseigné, `UAI_mere` vide. Le type doit être celui du regroupement.
- Rattachement collège ou lycée, SEGPA, SEP : `UAI_mere` renseigné (collège ou lycée), `Regroupement` vide.
- Circonscription : `UAI_mere` = circonscription, `Regroupement` vide. Lignes tenues par la mise à jour annuelle pour les écoles (voir ci-dessous).

`Date_debut` et `Date_fin` bornent le lien (lecture à une date d'observation) ; `MCS_origine` comme dans `Regroupements`. Avant toute écriture automatique, n8n cherche une ligne de même clé (`UAI_fille`, `Type_relation`, `Regroupement` ou `UAI_mere`, `Date_debut`) : si elle existe, il s'y rattache sans créer de doublon ; si seule la date diffère, il alerte le gestionnaire sans rien écraser.

Formule de `Relation_valide` :

```python
dates_ok = not ($Date_debut and $Date_fin and $Date_fin < $Date_debut)
if $Type_relation in ("RPI", "RPC", "RASED"):
  lien_ok = bool($Regroupement) and not $UAI_mere and $Regroupement.Type_regroupement == $Type_relation and $Regroupement.Code_valide
else:
  lien_ok = bool($UAI_mere) and not $Regroupement
# Deux liens de même type ne se chevauchent pas pour un même établissement
def chevauche(r):
  return (not r.Date_fin or not $Date_debut or r.Date_fin >= $Date_debut) and (not $Date_fin or not r.Date_debut or $Date_fin >= r.Date_debut)
seul = not any(chevauche(r) for r in Relations.lookupRecords(UAI_fille=$UAI_fille, Type_relation=$Type_relation) if r.id != $id)
return bool($UAI_fille and $UAI_fille.UAI_valide and lien_ok and dates_ok and seul)
```

### Historique des circonscriptions

À chaque passage, pour chaque école ouverte (`Source = API`) :

- lien en cours ou déjà programmé vers la circonscription de l'API : rien ;
- sinon le lien en cours reçoit `Date_fin` = veille du passage et un nouveau lien commence le jour du passage ;
- première fois : lien sans `Date_debut`, donc valable aussi pour le passé ;
- école fermée : son lien en cours se termine à `Date_fermeture` ;
- un lien dont la fin a été saisie à la main n'est pas modifié par la mise à jour annuelle.

### Clôture automatique (toutes relations)

À chaque ajout ou modification d'une ligne de `Relations` ayant une `Date_debut` (saisie manuelle, MCS ou mise à jour annuelle), le workflow `cloture-relations` :

- si c'est le lien le plus récent et qu'il n'a pas de fin : met `Date_fin` = veille de son début sur le lien précédent de même type du même établissement (fin vide ou postérieure) ;
- si un lien plus récent existe déjà (saisie d'historique) et qu'il n'a pas de fin : lui met `Date_fin` = veille du début du lien suivant.

Il ne relit que les identifiants reçus et n'écrit que `Date_fin`.

Historique antérieur (redécoupages passés) : fixer `Date_debut` du lien actuel, puis ajouter les liens anciens avec leur date de début (la fin est calculée) (l'UAI de la circonscription fermée doit exister dans `Annuaire`). Un chevauchement rend les deux lignes invalides.

## Lecture à une date

`Parametres.Date_observation` (vide : aujourd'hui) fixe la date de lecture, par exemple le 1er septembre d'une année scolaire passée.

`Active_obs` (Relations) :

```python
d = Parametres.lookupOne().Date_observation or TODAY()
return bool($Relation_valide and (not $Date_debut or $Date_debut <= d) and (not $Date_fin or $Date_fin >= d))
```

`Actif_obs` (Regroupements) :

```python
d = Parametres.lookupOne().Date_observation or TODAY()
return bool($Code_valide and (not $Date_debut or $Date_debut <= d) and (not $Date_fin or $Date_fin >= d))
```

`Ouvert_obs` (Annuaire, Booléen) :

```python
d = (Parametres.lookupOne().Date_observation or TODAY()).isoformat()
o = str($Date_ouverture or "")[:10]
f = str($Date_fermeture or "")[:10]
return (not o or o <= d) and (not f or f > d)
```

`Circonscription_obs` (Annuaire, Texte) :

```python
r = [x for x in Relations.lookupRecords(UAI_fille=$id, Type_relation="Circonscription") if x.Active_obs]
return r[0].UAI_mere.Nom_court if r else ""
```

`Regroupements_obs` (Annuaire, Texte) :

```python
r = Relations.lookupRecords(UAI_fille=$id)
return ", ".join(sorted(x.Regroupement.Code for x in r if x.Regroupement and x.Active_obs and x.Regroupement.Actif_obs))
```

Ces colonnes restent dans le document central : le widget transmet l'état actuel.

## Adresses directes

Adresses directes, souvent nominatives : à masquer dans les vues du document central et à réserver aux gestionnaires par une règle d'accès Grist sur `Saisie_mail_IEN`, `Saisie_mail_CPC_num`, `Saisie_mail_secretaire_circo`, `Mail_IEN`, `Mail_CPC_num`, `Mail_secretaire_circo` et `Mail_CPE` (lecture : propriétaires et compte de service en lecture).

Les adresses de l'IEN, du CPC numérique et du secrétariat se saisissent une fois, sur la ligne de la circonscription. Les colonnes `Mail_IEN`, `Mail_CPC_num`, `Mail_secretaire_circo`, `Tel_circo` et `Mail_circo` (formules) les reprennent pour chaque école d'après `Circonscription_UAI` ; `Tel_circo` et `Mail_circo` lisent `Tel_API` et `Mail_API` de la circonscription.

 Formule de `Contacts_caches_ok` (Booléen, à mettre en rouge quand faux) :

```python
import re
dom = [d.strip().lower() for d in (Parametres.lookupOne().Domaines_mail or "").split(",") if d.strip()]
def ok(m):
  return not m or bool(re.match(r"^[A-Za-z0-9._%+-]{1,64}@([A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,})$", m)) and m.split("@")[1].lower() in dom
circo = ($Nature or "") == "CIRCONSCRIPTION" or $Type_etab == "Administratif"
mails_circo = [$Saisie_mail_IEN, $Saisie_mail_CPC_num, $Saisie_mail_secretaire_circo]
return all(ok(m) for m in mails_circo + [$Mail_CPE]) and (circo or not any(mails_circo)) and ($Degre == "2D" or not $Mail_CPE)
```

Le widget d'une cible qui perd l'autorisation vide ces colonnes à sa mise à jour suivante.

## Presets et accès

Un preset (ligne de `Exports`, affichée « Exports (Presets) ») décrit le contenu servi ; chaque accès (ligne de `Cibles`) suit un ou plusieurs presets : une table par preset dans le widget de la cible (bouton « Annuaire [preset] », seul endroit où ce libellé est employé), un lien .xlsx par preset pour l'export. Le filtrage est fait par n8n : rien hors preset ne quitte le document central.

- `D1`, `D2` : 1er et 2d degré. `X` (automatique) : établissements hors degré, selon les types cochés (`Medico_social`, `Social`, `Penitentiaire`, `Administratif`).
- `Public`, `Prive` : secteurs.
- `Ouverts`, `Fermes` : établissements ouverts, fermés ou les deux.
- `Communes` : communes sans école publique 1D (lignes `Commune sans école`), absentes des autres presets.
- `Mairies` : le preset sert la table `Mairies` (une ligne par commune) à la place des établissements ; téléphone et e-mail de la mairie selon `Avec_contacts`.
- `Table` : identifiant de la table créée chez les cibles (`Annuaire_` + nom du preset), fixé à la création ; renommer le preset ne le change pas.
- `Avec_contacts` : contacts des établissements ou des mairies ; `Contacts_tel` et `Contacts_mail` précisent lesquels (aucun coché : les deux).
- `Contacts_sup` : contacts supplémentaires. 1er degré (`D1` coché) : `Sup_tel_circo`, `Sup_mail_circo`, `Sup_mails_directs` (IEN, secrétariat, CPC numérique). 2d degré (`D2` coché) : `Sup_mail_gest` (`Contact_mail_gest`), `Sup_mail_cpe`. Dans l'export .xlsx, les adresses directes, du gestionnaire (`Email_gest`) et du CPE (`Email_CPE`) ne sont servies qu'aux destinataires d'un domaine de `Parametres.Domaines_mail`.
- `GPS` : colonnes `Latitude` et `Longitude`.
- Décocher `Actif` suspend tous les accès du preset (réponse 404).

Page des presets : widget personnalisé, URL `<racine GitHub Pages>/Annuaire/exports/`, lié à `Exports`, accès complet. Elle affiche soit la liste (nom, contenu, état, nombre d'accès), soit le formulaire d'un preset ; la ligne n'est créée qu'au clic sur « Créer le preset ». Suppression avec confirmation.

Page des accès : widget personnalisé, URL `<racine GitHub Pages>/Annuaire/acces/`, sur la même page, lié à `Cibles`, accès complet : filtre par preset, ajout en lot (une ligne par accès, « adresse » ou « nom ; adresse », avec presets cochés, usage et expiration ; doublons ignorés), sélection puis Envoyer le lien, Appliquer presets, usage et expiration, Activer / désactiver, Renouveler le lien, Supprimer (confirmation sauf pour l'activation).

## Export .xlsx

Classeur au style des trames (tableau filtrable, en-têtes gris, dates JJ/MM/AA), produit par le nœud « Créer xlsx ». Colonnes définies dans « Filtrer selon profil », selon les degrés du preset :

- 1D seul : sans `Degre`, `Email_gest` ni `Email_CPE` ;
- 2D seul : sans `Degre`, circonscription, classes ni contacts de circonscription ;
- 1D et 2D, ou hors degré seul : toutes les colonnes.

Fichier nommé « Annuaire [preset] [département] - AAAA-MM-JJ.xlsx » (ex. « Annuaire 1D public ouverts 82 - 2026-12-21.xlsx »). Les colonnes de contacts et de coordonnées n'apparaissent que si le preset les inclut. Latitude et longitude sont en texte, avec un point décimal.

## Table Cibles

Une ligne par accès (affichée « Accès ») : un document Grist qui utilise le widget, un destinataire de l'export .xlsx, ou les deux. Le central n'a aucun accès aux documents cibles : c'est le widget de la cible qui vient chercher l'annuaire.

| Colonne | Rôle |
|---|---|
| `Actif` | décoché : le lien ne fonctionne plus |
| `Nom` | libellé libre (document ou service, sans nom de personne) |
| `Mail_contact` | adresse (fonctionnelle de préférence) qui reçoit le lien |
| `Preset` | presets servis (aucun actif : lien refusé) |
| `Usage` | Widget, Export xlsx ou Les deux ; un jeton n'ouvre que l'usage prévu |
| `Expire_le` | dernier jour de validité (vide : sans limite) |
| `Jeton` | UUID propre à l'accès, contenu dans ses liens |
| `Lien_export` | liens .xlsx, un par preset actif (usage Export xlsx ou Les deux) |
| `Envoyer_modele` | coché par la page des accès ; remis à faux après envoi |
| `Modele_envoye_le` | date et heure du dernier envoi du lien |
| `Envoi_bilan` | compte rendu du dernier envoi : « Envoyé le … » ou « Non envoyé : » + motif |
| `Dernier_appel` | date du dernier appel du widget ou du dernier téléchargement |
| `Relance_le` | date de la dernière relance pour inactivité |

Formule de `Lien_export` :

```python
if $Usage not in ("Export xlsx", "Les deux") or not $Jeton:
  return ""
base = (Parametres.lookupOne().Url_export or "").strip()
if not base.startswith("https://"):
  return ""
return "\n".join(base + "?t=" + $Jeton + "&p=" + str(p.id) for p in $Preset if p.Actif)
```

Formule de `Statut` :

```python
if not $Actif:
  return "Désactivée"
if not any(p.Actif for p in $Preset):
  return "Sans preset actif"
if $Expire_le and $Expire_le < TODAY():
  return "Expirée"
if not $Dernier_appel:
  return "Jamais connectée"
if (TODAY() - $Dernier_appel).days > 365:
  return "Inactive"
return "Active"
```

Nouvel accès : l'ajouter dans la page des accès, le sélectionner puis « Envoyer le lien ». Un webhook Grist (table `Cibles`, colonne `Envoyer_modele`) déclenche `envoi-lien`, qui relit tout dans Grist et envoie selon l'usage le lien du widget (domaines autorisés seulement) et les liens .xlsx (copie à `Mail_reponse`), puis écrit le compte rendu dans `Envoi_bilan` (envoyé, motif du refus ou échec de la messagerie). Pour le widget, le contact reçoit son lien personnel (`Url_widget#t=Jeton`) et les étapes : ajouter une page avec un widget personnalisé, coller le lien, accorder l'accès complet. Le widget ne crée aucune table d'office : la cible choisit, sous « Ajouter : », un ou plusieurs boutons « Annuaire [preset] », un par preset de son accès, chacun créant sa table (`Exports.Table`). Colonnes et libellés définis dans `COLONNES` de `widget.js` : `Tel_API` → Téléphone, `Mail_API` → Email établ, vides si le preset exclut les contacts ; contacts supplémentaires → Email_gest, Tél circo, Email circo, IEN, CPC num, Secr. Circo, Email_CPE, et coordonnées GPS : colonnes créées seulement si le preset les inclut ; chaque table présente est mise à jour à chaque ouverture de la page. Chaque table retire les établissements sortis de son preset (changement d'état ou de réglage) ; une référence vers une ligne retirée devient vide. `Commentaire` reprend les annotations du gestionnaire central destinées aux cibles (ex. « Établissement labellisé en 2025 ») : rien de confidentiel ni de nominatif. Les colonnes ajoutées par l'utilisateur ne sont jamais modifiées. L'ordre des colonnes est fixé à la création de la table : pour l'appliquer à une table existante, la supprimer puis relancer le widget.

Suivi annuel : le 1er juillet, les accès sans appel ni téléchargement depuis 12 mois sont relancés par e-mail ; le 31 août, ceux restés sans appel sont désactivés. Le gestionnaire reçoit un bilan. La suppression des lignes reste manuelle ; pour réactiver un accès, recocher `Actif`.

## Sauvegardes

Pas de sauvegarde externe : les données publiques se rechargent depuis data.gouv.fr et chaque cible garde ses tables d'annuaire. L'historique des versions de Grist suffit pour les saisies manuelles.

## Sécurité

- Contenu filtré par n8n selon le preset de chaque accès ; adresses directes, du gestionnaire et du CPE servies selon le preset, et dans l'export .xlsx aux seuls destinataires des domaines autorisés.
- Aucun accès aux documents cibles : le widget lit l'annuaire et écrit uniquement dans sa propre table.
- Webhook du flux cible : lecture seule, jeton UUID actif d'usage Widget ou Les deux requis (refus : 404 avec la seule adresse fonctionnelle `Mail_reponse`), transmis dans le corps de la requête (jamais dans l'URL) ; CORS limité à l'origine du widget ; exécutions réussies non conservées.
- Widget : jeton lu dans l'ancre de l'URL (non transmis à l'hébergeur), politique de sécurité du contenu restrictive, données contrôlées (UAI, types, longueur) et affichées sans HTML.
- Webhook d'envoi du lien : n'utilise que les identifiants de lignes reçus, relit tout depuis Grist et n'envoie le lien du widget qu'aux domaines autorisés.
- Webhook d'export, en lecture seule, accessible uniquement avec le jeton UUID d'un accès actif, non expiré, d'usage Export xlsx ou Les deux ; jeton révocable dans Grist ; exécutions réussies non conservées.
- Webhook d'importation manuelle : contenu ignoré, la demande est relue dans Grist ; la case est décochée dès le début du traitement.
- Page de réglages : aucune donnée hors du document central, valeurs contrôlées avant écriture.
- Clés Grist uniquement dans les identifiants n8n.
- Valeurs vérifiées avant écriture (format UAI, code département, liste fermée de colonnes) ; cellules commençant par `= + - @` neutralisées dans l'export.
