
import { writable, derived, get } from 'svelte/store';

export type RegistryItem = {
    uuid: string;
};

export function createRegistry<T extends RegistryItem>() {
    const store = writable<Map<string, T>>(new Map());

    return {
        subscribe: store.subscribe,

        register(item: T) {
            store.update(items => {
                const next = new Map(items);
                next.set(item.uuid, item);
                return next;
            });

            return item;
        },

        registerMany(items: T[]) {
			store.update(current => {
				const next = new Map(current);

				for (const item of items) {
					next.set(item.uuid, item);
				}

				return next;
			});
		},

        get(uuid: string): T | undefined {
            return get(store).get(uuid);
        },

        select(uuid: string) {
            return derived(store, $store => $store.get(uuid));
        },

        has(uuid: string): boolean {
            return get(store).has(uuid);
        },

        update(uuid: string, data: Partial<T>) {
			store.update(items => {
				const current = items.get(uuid);
				if (!current) return items;

				const next = new Map(items);
				next.set(uuid, { ...current, ...data, uuid });

				return next;
			});
		},

        unregister(uuid: string) {
            store.update(items => {
                if (!items.has(uuid)) return items;

                const next = new Map(items);
                next.delete(uuid);

                return next;
            });
        },

        clear() {
            store.set(new Map());
        },

        getAll(): T[] {
            return Array.from(get(store).values());
        },

        selectAll() {
            return derived(store, $store => Array.from($store.values()));
        },

        get size(): number {
            return get(store).size;
        }
    };
}
