
import { writable, derived, get } from 'svelte/store';

export type RegistryItem = {
    uuid: string;
};
export type RegistryTypeItem = {
    type: string;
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
export function createTypeRegistry<T extends RegistryTypeItem>() {
    const store = writable<Map<string, T>>(new Map());
    
    return {
        subscribe: store.subscribe,

        register(item: T) {
            store.update(items => {
                const next = new Map(items);
                next.set(item.type, item);
                return next;
            });

            return item;
        },

        registerMany(items: T[]) {
			store.update(current => {
				const next = new Map(current);

				for (const item of items) {
					next.set(item.type, item);
				}

				return next;
			});
		},

        get(type: string): T | undefined {
            return get(store).get(type);
        },

        select(type: string) {
            return derived(store, $store => $store.get(type));
        },

        has(type: string): boolean {
            return get(store).has(type);
        },

        update(type: string, data: Partial<T>) {
			store.update(items => {
				const current = items.get(type);
				if (!current) return items;

				const next = new Map(items);
				next.set(type, { ...current, ...data, type });

				return next;
			});
		},

        unregister(type: string) {
            store.update(items => {
                if (!items.has(type)) return items;

                const next = new Map(items);
                next.delete(type);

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

/**
 * Registry for entities identified by an auto-incrementing numeric ID.
 * IDs are allocated by create() and remain unique for the lifetime of the registry.
 */
export type IdRegistryItem = {
    id: number;
};

export function createIdRegistry<T extends IdRegistryItem>() {
    const store = writable<Map<number, T>>(new Map());
    const dragDisabled = writable<Set<number>>(new Set());
    let nextId = 1;

    function setDraggable(id: number, enabled: boolean) {
        dragDisabled.update(disabled => {
            const next = new Set(disabled);
            if (enabled) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    function enableDrag(id: number) {
        setDraggable(id, true);
    }

    function disableDrag(id: number) {
        setDraggable(id, false);
    }

    return {
        subscribe: store.subscribe,

        create(data: Omit<T, 'id'>): number {
            const id = nextId++;
            const item = { ...data, id } as T;

            store.update(items => {
                const next = new Map(items);
                next.set(id, item);
                return next;
            });

            return id;
        },

        register(item: T) {
            if (!Number.isSafeInteger(item.id) || item.id < 1) {
                throw new Error('Registry IDs must be positive safe integers.');
            }

            store.update(items => {
                const next = new Map(items);
                next.set(item.id, item);
                return next;
            });

            nextId = Math.max(nextId, item.id + 1);
            return item;
        },

        registerMany(items: T[]) {
            store.update(current => {
                const next = new Map(current);

                for (const item of items) {
                    if (!Number.isSafeInteger(item.id) || item.id < 1) {
                        throw new Error('Registry IDs must be positive safe integers.');
                    }
                    next.set(item.id, item);
                    nextId = Math.max(nextId, item.id + 1);
                }

                return next;
            });
        },

        get(id: number): T | undefined {
            return get(store).get(id);
        },

        select(id: number) {
            return derived(store, $store => $store.get(id));
        },

        /** Controls whether a component can be dragged in the editor. */
        setDraggable,
        enableDrag,
        disableDrag,

        isDraggable(id: number): boolean {
            return !get(dragDisabled).has(id);
        },

        selectDraggable(id: number) {
            return derived(dragDisabled, disabled => !disabled.has(id));
        },

        has(id: number): boolean {
            return get(store).has(id);
        },

        update(id: number, data: Partial<T>) {
            store.update(items => {
                const current = items.get(id);
                if (!current) return items;

                const next = new Map(items);
                next.set(id, { ...current, ...data, id });

                return next;
            });
        },

        unregister(id: number) {
            store.update(items => {
                if (!items.has(id)) return items;

                const next = new Map(items);
                next.delete(id);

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
