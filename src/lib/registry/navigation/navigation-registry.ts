import { createRegistry } from '../registry';
import { navigationApi } from './navigation-api';
import type {
    HiddenCustomTable,
    NavigationGroup,
    NavigationGroupContent
} from './navigation-types';

export const navigationGroups = createRegistry<NavigationGroup>();
export const hiddenCustomTables = createRegistry<HiddenCustomTable>();
export const navigationGroupContents = createRegistry<NavigationGroupContent>();

/**
 * Charge et enregistre les groupes, les tables masquées et le contenu
 * (tables + feuilles de dashboard) de chaque groupe.
 */
export async function registerNavigation() {
    const [groups, hiddenTableUuids] = await Promise.all([
        navigationApi.groups(),
        navigationApi.hiddenTables()
    ]);

    const contents = await Promise.all(
        groups.map(async (group) => {
            const [tables, sheets] = await Promise.all([
                navigationApi.groupTables(group.uuid),
                navigationApi.groupSheets(group.uuid)
            ]);

            return {
                group_uuid: group.uuid,
                tables,
                sheets
            };
        })
    );

    navigationGroups.clear();
    hiddenCustomTables.clear();
    navigationGroupContents.clear();

    navigationGroups.registerMany(groups);
    hiddenCustomTables.registerMany(hiddenTableUuids.map(uuid => ({ uuid })));
    navigationGroupContents.registerMany(
        contents.map(content => ({
            uuid: content.group_uuid,
            ...content
        }))
    );
}
