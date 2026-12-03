# À traiter

**À traiter** est une extension Chrome pour mettre de côté un lien, un bug, une notion ou une idée et y revenir plus tard. Un titre suffit pour créer une fiche. L’extension utilise HTML, CSS et JavaScript natifs avec Manifest V3.

## Installation dans Chrome

1. Récupère le dossier du projet. Si tu as téléchargé une archive ZIP depuis GitHub, extrais-la.
2. Ouvre `chrome://extensions` et active le **Mode développeur**.
3. Clique sur **Charger l’extension non empaquetée** et sélectionne le dossier qui contient `manifest.json`.
4. Ouvre le menu des extensions et clique sur **À traiter**. Tu peux aussi l’épingler à la barre d’outils.

Après une modification du code, clique sur **Recharger** dans `chrome://extensions`, puis actualise les pages Web déjà ouvertes pour remettre le bouton flottant à jour.

## Prise en main

1. Ouvre le popup, clique sur **Nouvelle fiche**, saisis « Comprendre les webhooks » et clique sur **Enregistrer**. La fiche apparaît dans **À traiter** avec le type **Autre**.
2. Pour garder une page, ouvre **Nouvelle fiche** sur cette page, clique sur **Capturer cette page**, puis vérifie le titre et le lien avant d’enregistrer.
3. Pour garder un extrait, sélectionne du texte sur une page Web. Clique sur **+ À traiter** près du texte ou choisis **Ajouter à « À traiter »** dans le menu clic droit. L’extrait est enregistré directement dans la note d’une nouvelle fiche.
4. Quand tu as terminé, ouvre la fiche avec **Modifier** pour compléter ta note, enregistre, puis clique sur **Marquer comme traitée**. Tu retrouves la fiche dans **Traité**.

## Mettre les captures en pause

Coche **Mettre les captures en pause** dans le popup pour désactiver la capture de l’onglet et masquer les deux raccourcis de sélection. Tu peux toujours consulter, modifier et ajouter manuellement des fiches. Le réglage est conservé dans le profil du navigateur. Décoche la case pour reprendre les captures.

Pour désactiver toute l’extension, utilise son interrupteur dans `chrome://extensions`.

## Fonctionnalités

- **Gestion complète des fiches** : créer, modifier, passer entre les statuts *À traiter* et *Traité*, et supprimer avec boîte de confirmation.
- **Types de fiches** : `Notion`, `Bug`, `Lien`, `Idée` et `Autre`, avec badges colorés dans la liste.
- **Recherche et filtres** : recherche instantanée (insensible à la casse et aux accents) sur le titre, la note et le lien, combinée à un filtre par type et aux onglets `À traiter` / `Traité` avec compteurs.
- **Capture de la page active** : bouton *Capturer cette page* dans le formulaire pour remplir automatiquement le titre et l'URL de l'onglet actif (`http://` ou `https://`).
- **Capture directe du texte sélectionné** (pages `http://*/*` et `https://*/*`) :
  - **Bouton flottant `+ À traiter`** qui apparaît près de la sélection sur la page pour enregistrer en un clic.
  - **Menu contextuel** au clic droit : *Ajouter à « À traiter »*.
- **Badge sur l'icône** : affiche le nombre de fiches en attente (`99+` au-delà de 99, masqué lorsqu'il n'y en a aucune).
- **Stockage local** : les fiches sont enregistrées dans `chrome.storage.local` sous le préfixe `card:`.

## Structure du projet

| Fichier | Rôle |
| --- | --- |
| `manifest.json` | Configuration Manifest V3, permissions (`storage`, `activeTab`, `contextMenus`) et déclaration du script de contenu. |
| `popup.html` | Structure HTML du popup (barre supérieure, formulaire repliable, filtres, liste des fiches, dialogue de suppression). |
| `popup.css` | Mise en page (`400px` de large), thèmes clair et sombre automatiques (`prefers-color-scheme`), badges par type et styles du formulaire et des cartes. |
| `popup.js` | Logique du popup : chargement/enregistrement, recherche, filtres, édition, changement de statut, suppression et synchronisation via `chrome.storage.onChanged`. |
| `background.js` | Service worker : création du menu contextuel, réception des messages `save-selection` et mise à jour du badge de l'icône. |
| `content.js` | Affiche le bouton flottant `+ À traiter` lors d’une sélection de texte, selon le réglage de pause. |
| `card-storage.js` | Helpers partagés (`cardKeyPrefix`, `isWebLink`, `newCard`, `writeCard`). |

## Pages compatibles et données

- La capture de page et la capture de sélection sont limitées aux URL en `http://` et `https://`. Le bouton flottant est indisponible sur les pages où Chrome bloque les scripts de contenu, comme le Chrome Web Store.
- Les fiches et le réglage de pause sont stockés dans `chrome.storage.local`, dans le profil du navigateur.
