# Mizan II — Gestion du catalogue

Application web de gestion du catalogue d'une bijouterie, développée en JavaScript vanilla avec des modules ES.

Le projet permet de consulter les articles du catalogue, rechercher et filtrer les résultats, créer de nouveaux articles, modifier leurs informations et changer leur disponibilité.

## Fonctionnalités

### 1. Consultation du catalogue — GET

- Récupération de la liste des articles depuis l'API.
- Consultation des détails d'un article.
- Affichage dynamique des articles sous forme de cartes.
- Recherche par titre, sans distinction entre majuscules et minuscules.
- Filtrage des articles selon leur statut.
- Tri des résultats par titre, prix ou date.
- Combinaison de la recherche, du filtre et du tri.

### 2. Création d'un article — POST

Un formulaire permet d'ajouter un nouvel article au catalogue.

**Validation des champs :**

| Champ       | Règle                            |
| ----------- | -------------------------------- |
| Titre       | Entre 3 et 80 caractères         |
| Description | Au moins 10 caractères           |
| Prix        | Nombre strictement supérieur à 0 |

Pendant l'envoi :

- Le bouton est désactivé.
- Un indicateur informe l'utilisateur que l'article est en cours d'ajout.
- Un message de confirmation apparaît en cas de succès.
- En cas d'erreur, un message explicatif est affiché et les données saisies sont conservées.

### 3. Modification complète — PUT

Chaque article dispose d'un bouton de modification.

- Le formulaire est prérempli avec les informations de l'article sélectionné.
- Les mêmes règles de validation que lors de la création sont appliquées.
- Les modifications sont envoyées avec une requête PUT.
- L'état local du catalogue est actualisé après le succès de la requête.

PUT remplace la représentation complète d'une ressource. C'est une méthode idempotente : envoyer plusieurs fois la même représentation produit le même état final.

### 4. Modification partielle — PATCH

La disponibilité d'un article peut être modifiée directement depuis sa carte.

Deux statuts sont utilisés :

- `available`
- `unavailable`

Seule la propriété à modifier est envoyée dans la requête PATCH.

PATCH permet donc de modifier une partie d'une ressource sans renvoyer toutes ses propriétés.

PATCH n'est pas nécessairement idempotente par définition. Cependant, définir un statut à une valeur précise, comme `available`, est une opération idempotente.

## Technologies utilisées

- HTML5
- CSS3
- JavaScript vanilla
- Modules ES
- Fetch API
- JSONPlaceholder
- Local state management

Aucun framework JavaScript n'est utilisé.

## API

Le projet utilise [JSONPlaceholder](https://jsonplaceholder.typicode.com/) comme API de test.

**Endpoint utilisé :**

`https://jsonplaceholder.typicode.com/posts`

| Méthode | Endpoint     | Utilisation                       |
| ------- | ------------ | --------------------------------- |
| GET     | `/posts`     | Récupérer les articles            |
| GET     | `/posts/:id` | Consulter un article              |
| POST    | `/posts`     | Créer un article                  |
| PUT     | `/posts/:id` | Modifier complètement un article  |
| PATCH   | `/posts/:id` | Modifier partiellement un article |

### Structure d'un article

Les données utilisées par l'interface suivent cette structure :

```js
{
  id: 1,
  title: "Gold Ring",
  description: "18-carat gold ring",
  price: 2500,
  status: "available",
  date: "2026-11-20"
}
```

JSONPlaceholder fournit notamment `id`, `title` et `body`. L'application adapte `body` en `description`. Les propriétés `price`, `status` et `date` sont des données simulées côté application.

### Limitation de JSONPlaceholder

JSONPlaceholder simule les opérations de création et de modification, mais ne conserve pas réellement les changements sur son serveur.

Par conséquent :

- Les réponses POST, PUT et PATCH peuvent confirmer une opération sans modifier durablement les données distantes.
- L'application conserve les modifications dans son état local afin que l'interface reflète les actions effectuées.
- Un nouveau chargement depuis le serveur peut ramener les données initiales.

## Architecture du projet

```text
Mizan II/
│
├── index.html
│
├── css/
│   └── style.css
│
└── js/
    ├── config.js
    ├── api.js
    ├── calculator.js
    ├── chart.js
    ├── main.js
    ├── ui.js
    ├── catalogue-api.js
    └── catalogue-state.js
```

### Responsabilités des modules

| Module               | Responsabilité                                  |
| -------------------- | ----------------------------------------------- |
| `catalogue-api.js`   | Requêtes HTTP liées au catalogue                |
| `catalogue-state.js` | Gestion de l'état local des articles            |
| `ui.js`              | Création et affichage des éléments du catalogue |
| `main.js`            | Orchestration, événements et interactions       |
| `config.js`          | Configuration et constantes                     |

La séparation entre les services, l'état et l'interface permet de garder une organisation claire et de faciliter la maintenance.

## Lancer le projet

Le projet utilise des modules ES. Il doit donc être exécuté depuis un serveur HTTP.

1. Cloner le dépôt Git.
2. Ouvrir le dossier dans VS Code.
3. Lancer Live Server sur `index.html`.
4. Ouvrir l'adresse locale fournie par Live Server.

Aucune clé API ni installation de dépendances n'est nécessaire.

## Tests effectués

Tests manuels réalisés :

- Récupération et affichage des articles.
- Recherche par titre.
- Filtrage par statut.
- Tri des résultats.
- Consultation des détails d'un article.
- Validation des champs du formulaire de création.
- Création d'un article avec POST.
- Affichage des états de chargement, succès et erreur lors de la création.
- Préremplissage du formulaire de modification.
- Modification complète avec PUT.
- Modification du statut avec PATCH.
- Conservation des propriétés non modifiées lors d'un PATCH.

## Limites et évolutions

L'API utilisée est une API de démonstration. Une API persistante, telle que json-server ou un véritable backend, serait nécessaire pour conserver durablement les modifications.

Les fonctionnalités de suppression, de cache hors ligne et de persistance des préférences ne sont pas documentées comme terminées dans cette version.
