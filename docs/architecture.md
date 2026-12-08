# Architecture

## Chargement de l'application

Le layout racine charge au montage :

1. `GET auth/session`
2. le chargement des tableaux via `GET /custom-tables?include=fields`
3. l'enregistrement des types de champs par défaut
4. l'affichage de l'arborescence Svelte une fois les données initiales disponibles

Une erreur de chargement est consignée dans la console. Les erreurs HTTP 401 déclenchent `POST /auth/refresh`; si le rafraîchissement échoue, l'utilisateur est redirigé vers `/login`.

## Organisation des routes

| Route | Rôle |
| --- | --- |
| `/` | Page d'accueil |
| `/login` | Authentification |
| `/register` | Création d'utilisateur |
| `/workspace` | Tableau de bord de l'espace de travail |
| `/workspace/tables` | Liste et création des tableaux |
| `/workspace/tables/[table_uuid]` | Édition d'un tableau |
| `/workspace/settings` | Paramètres de l'espace de travail |

Le layout `/workspace` encapsule la barre latérale, l'en-tête et le contenu.

## Registres

Deux registres génériques utilisent des stores Svelte :

- `createRegistry<T>()` indexe les éléments par `uuid`
- `createTypeRegistry<T>()` indexe les éléments par `type`

Les tableaux sont enregistrés dans `customTables` et les champs dans `customTableFields`. Les types disponibles sont enregistrés dans `customTableFieldTypes`.

Chaque opération expose notamment `register`, `registerMany`, `get`, `select`, `has`, `update`, `unregister`, `clear`, `getAll` et `selectAll`.

## Flux d'un tableau

1. `registerCustomTables()` charge les tableaux et leurs champs.
2. Chaque champ est placé dans `customTableFields`.
3. La route utilise `customTables.select(table_uuid)` pour retrouver le tableau actif.
4. `DatabaseTable` assemble l'en-tête, les lignes, les filtres et les dialogues.
5. Le type du champ est résolu dans `customTableFieldTypes`, puis ses composants sont utilisés.

## Client API

Le client est centralisé dans `src/lib/api.js`. Il crée deux clients Axios :

- `api` pour les requêtes authentifiées
- `refreshApi` pour le rafraîchissement de session

La variable publique `PUBLIC_API_URL` vient de l'environnement SvelteKit. Sa valeur est `http://localhost:3000` lorsqu'elle n'est pas définie.

Les helpers `get`, `post`, `put`, `patch` et `del` retournent directement `response.data`.
