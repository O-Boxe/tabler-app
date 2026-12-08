# Types de champs

Les types de champs sont enregistrés dans `customTableFieldTypes` par `registerDefaultFieldType()`.

## Contrat

Une définition implémente `CustomFieldType<TConfig, TValue>`.

Elle doit fournir :

- `type` : identifiant stable utilisé par l'API
- `label` : nom affiché dans l'interface
- `description` : texte optionnel
- `filterOperators` : opérateurs disponibles pour les filtres
- `defaultConfig()` : configuration initiale
- `getChildFields()` : champs enfants optionnels
- `ConfigComponent` : écran de configuration
- `FilterInputComponent` : saisie optionnelle utilisée par les filtres
- `InputComponent` : saisie en mode édition
- `LineInputComponent` : saisie optionnelle dans une ligne structurée
- `DisplayComponent` : rendu en lecture seule

## Types disponibles

| Identifiant | Description |
| --- | --- |
| `text` | Texte libre |
| `uuid` | Identifiant UUID |
| `id` | Identifiant système |
| `boolean` | Valeur vraie ou fausse |
| `date` | Date sans heure |
| `datetime` | Date avec heure |
| `decimal` | Valeur décimale |
| `json` | Valeur JSON |
| `multiselect` | Plusieurs options prédéfinies |
| `number` | Nombre |
| `relation` | Référence vers un enregistrement |
| `relation_multiple` | Liste de références |
| `select` | Option prédéfinie unique |
| `calculation` | Valeur calculée |
| `created_at` | Date de création système |
| `updated_at` | Date de modification système |

## Ajouter un type

1. Créer un dossier sous `src/lib/registry/custom-table-fields/field-types/<nom>/`.
2. Ajouter les types TypeScript dans `types.ts`.
3. Ajouter les composants `Config`, `Input`, `Display` et, si nécessaire, les composants de filtre ou de ligne.
4. Exporter un objet `CustomFieldType` depuis `index.ts`.
5. Importer et enregistrer le type dans `custom-table-field-types-registry.ts`.
6. Ajouter des tests unitaires pour la configuration ou les règles de résolution.

Conserver `type` comme identifiant stable : renommer cette valeur peut rendre incompatibles les champs déjà enregistrés par l'API.

## Relations multiples

Le type `relation_multiple` référence plusieurs enregistrements d'une autre table.

Sa configuration contient notamment :

- `table_uuid` : table cible
- `line_management.enabled` : active la gestion en lignes
- `hide_column_labels` : masque les libellés des colonnes
- `hide_field_labels` : masque les libellés des champs
- `show_row_numbers` : affiche les numéros de ligne
- `columns` : colonnes composées de champs de la table cible
- `header_field_uuid` et `footer_field_uuid` : champs optionnels d'en-tête et de pied

La valeur peut être :

- un UUID ou identifiant de relation ; ou
- un objet contenant `id` et les champs ligne saisis localement.
