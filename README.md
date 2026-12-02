# À traiter

Extension Chrome (Manifest V3) permettant de garder un carnet personnel de liens, bugs, notions et idées à retrouver et traiter plus tard.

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
| `content.js` | Script injecté sur les pages Web pour afficher le bouton flottant `+ À traiter` lors d'une sélection de texte (isolé en Shadow DOM). |
| `card-storage.js` | Helpers partagés (`cardKeyPrefix`, `isWebLink`, `newCard`, `writeCard`). |

## Installation (mode développeur)

1. Ouvrir `chrome://extensions` dans Chrome (ou `edge://extensions` dans Edge).
2. Activer le **Mode développeur**.
3. Cliquer sur **Charger l'extension non empaquetée** et sélectionner le dossier du projet.
4. En cas de mise à jour, recharger l'extension depuis `chrome://extensions` puis actualiser les onglets Web déjà ouverts pour réinjecter `content.js`.

## Limitations

- Les pages internes du navigateur (`chrome://*`, `edge://*`) et le Chrome Web Store bloquent l'injection des scripts de contenu par sécurité ; la capture de page et la capture de sélection sont limitées aux URL en `http://` et `https://`.
- Les données étant stockées dans `chrome.storage.local`, elles restent locales au profil du navigateur.
