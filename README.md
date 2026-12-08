# Tabler App

Interface web de gestion de tableaux personnalisables, construite avec SvelteKit 3 et Svelte 5.

L'application permet de gérer une session utilisateur, des tableaux, leurs champs et leurs enregistrements. Les champs sont extensibles via un registre de types, notamment les relations, les sélections multiples, les calculs et les champs structurés.

## Dépôt associé

Ce frontend est conçu pour fonctionner avec le dépôt backend du projet.

- **Backend :** [tabler](https://github.com/O-Boxe/tabler)

## Fonctionnalités

- Authentification par session avec cookie, actualisation automatique du token et redirection vers `/login`
- Création et affichage des tableaux personnalisés
- Enregistrement des champs associés à chaque tableau
- Vue éditable des lignes et colonnes
- Types de champs configurables :
  - texte, UUID, ID, booléen
  - date, date-heure
  - nombre, décimal, JSON
  - sélection simple et sélection multiple
  - relation simple et relation multiple
  - calcul
  - champs système `created_at` et `updated_at`
- Filtres avancés et mise en page personnalisée des fiches
- Gestion en lignes des relations multiples

## Stack technique

- Svelte 5 avec les runes
- SvelteKit 3
- TypeScript
- Vite 8
- Tailwind CSS 4
- shadcn-svelte / bits-ui
- Axios
- Vitest et Playwright

## Prérequis

- Node.js compatible avec Vite 8 (20.19+ ou 22.12+)
- npm
- Une API compatible disponible, avec gestion des cookies sur HTTP
- Chromium est installé automatiquement par la commande de test E2E si nécessaire

Par défaut, le frontend contacte `http://localhost:3000`.

## Installation

```sh
npm install
cp .env .env
```

Définissez si nécessaire l'URL publique de l'API :

```dotenv
VITE_PUBLIC_API_URL=http://localhost:3000
```

Commencez ensuite l'API, puis lancez le frontend :

```sh
npm run dev
```

L'application est disponible par défaut sur `http://localhost:5173`.

Pour ouvrir directement le navigateur :

```sh
npm run dev -- --open
```

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Lance le serveur de développement Vite |
| `npm run build` | Produit le build de production |
| `npm run preview` | Sert localement le build de production |
| `npm run check` | Synchronise SvelteKit puis vérifie les types |
| `npm run lint` | Vérifie Prettier et ESLint |
| `npm run format` | Formate le projet avec Prettier |
| `npm run test:unit` | Lance Vitest en mode interactif |
| `npm run test` | Lance les tests unitaires puis les tests E2E |
| `npm run test:e2e` | Installe Chromium puis lance Playwright |

Pour exécuter les tests unitaires une seule fois :

```sh
npm run test:unit -- --run
```

## Architecture rapide

```text
src/
├── routes/                 Pages et layouts SvelteKit
├── lib/
│   ├── api.js              Client Axios et gestion de la session
│   ├── components/         Composants d'interface réutilisables
│   ├── registry/           Registres des tableaux et des types de champs
│   └── hooks/              Utilitaires Svelte
└── app.html
docs/
├── architecture.md         Organisation interne et flux principaux
├── field-types.md          Contrats des types de champs et extension
└── development.md          Installation, vérifications et conventions
```

Les tableaux et champs sont chargés au démarrage depuis `/custom-tables?include=fields`, puis enregistrés dans des stores Svelte. Les types de champs sont enregistrés séparément afin de fournir leurs composants de configuration, saisie et affichage.

Documentation détaillée :

- [Architecture](./docs/architecture.md)
- [Types de champs](./docs/field-types.md)
- [Guide de développement](./docs/development.md)

## API attendue

Le client utilise actuellement les services suivants :

| Endpoint | Utilisation |
| --- | --- |
| `GET /auth/session` | Charge l'utilisateur courant |
| `POST /auth/login` | Ouvre une session |
| `POST /auth/refresh` | Rafraîchit une session expirée |
| `POST /auth/logout` | Ferme la session |
| `POST /users` | Crée un utilisateur |
| `GET /custom-tables?include=fields` | Charge les tableaux et leurs champs |
| `POST /custom-tables` | Crée un tableau |
| `DELETE /custom-fields/:uuid` | Supprime un champ |

Les échanges sont effectués avec `withCredentials: true`. Pour que les cookies soient acceptés en développement, l'API doit autoriser l'origine du frontend et les informations d'identification.

## Build de production

```sh
npm run build
npm run preview
```

Le projet utilise `@sveltejs/adapter-auto`. Le déploiement doit être réalisé avec un adaptateur adapté à la cible d'hébergement. Voir la [configuration SvelteKit](https://svelte.dev/docs/kit/adapters).
