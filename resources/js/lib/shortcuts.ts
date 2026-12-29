export const MAX_SHORTCUT_SLOTS = 8;

export interface PartitionedShortcuts<T> {
    visible: T[];
    overflow: T[];
    hasOverflow: boolean;
}

export function partitionShortcutTiles<T>(
    items: readonly T[],
    maxSlots: number = MAX_SHORTCUT_SLOTS,
): PartitionedShortcuts<T> {
    if (items.length <= maxSlots) {
        return {
            visible: [...items],
            overflow: [],
            hasOverflow: false,
        };
    }

    const visibleCount = Math.max(0, maxSlots - 1);

    return {
        visible: items.slice(0, visibleCount),
        overflow: items.slice(visibleCount),
        hasOverflow: true,
    };
}
