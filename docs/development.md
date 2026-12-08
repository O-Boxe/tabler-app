# Guide de développement

## Préparer l'environnement

```sh
npm install
cp .env.example .env
npm run dev
```

L'API doit être démarrée sur `PUBLIC_API_URL`. Elle doit accepter les cookies en provenance de l'origine Vite et fournir les endpoints décrits dans le README.

## Vérifications locales

Avant de proposer une modification :

```sh
npm run check
npm run lint
npm run test:unit -- --run
npm run build
```

Pour les parcours navigateur :

```sh
npm run test:e2e
```

Si Playwright ne trouve pas Chromium, le script `test:e2e` tente de l'installer.

## Conventions

- Utiliser le mode runes de Svelte 5 pour les nouveaux composants.
- Préférer les imports avec l'alias `#lib` pour les modules internes.
- Ajouter les nouvelles constantes de configuration dans `.env.example`.
- Ne committer ni cookie, ni jeton, ni secret.
- Grouper les comportements de champs dans leur dossier `field-types`.
- Conserver les définitions publiques des composants dans `index.ts` du type concerné.
- Ajouter un test ciblé lorsque le comportement introduit ou corrige une règle calculable.

## Fichiers générés

Les fichiers générés suivants ne doivent pas être modifiés à la main :

- `.svelte-kit/`
- `node_modules/`
- `.env`
- rapports ou artefacts Playwright temporaires
