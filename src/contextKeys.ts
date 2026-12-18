// RSCode evaluates every `config.*` term in a `when` clause as false, which hid
// the whole view. The settings those clauses read are mirrored into context
// keys set from code, and package.json reads the keys instead.

export const CONTEXT_KEY_PREFIX = 'gitTreeCompare.cfg.';

export interface MirroredSetting {
    readonly setting: string;
    readonly fallback: boolean | string;
}

export interface ContextKeyEntry {
    readonly key: string;
    readonly value: boolean | string;
}

export const MIRRORED_SETTINGS: readonly MirroredSetting[] = [
    { setting: 'git.enabled', fallback: true },
    { setting: 'gitTreeCompare.diffMode', fallback: 'merge' },
    { setting: 'gitTreeCompare.openChanges', fallback: true },
    { setting: 'gitTreeCompare.openChangesWithDifftool', fallback: false },
    { setting: 'gitTreeCompare.showCheckboxes', fallback: false },
    { setting: 'gitTreeCompare.showCommitsPanel', fallback: false },
];

const isContextValue = (value: unknown): value is boolean | string =>
    typeof value === 'boolean' || typeof value === 'string';

export function contextKeyEntries(read: (setting: string) => unknown): readonly ContextKeyEntry[] {
    return MIRRORED_SETTINGS.map(({ setting, fallback }) => {
        const configuredValue = read(setting);
        return {
            key: CONTEXT_KEY_PREFIX + setting,
            value: isContextValue(configuredValue) ? configuredValue : fallback,
        };
    });
}

export function affectsMirroredSetting(affects: (setting: string) => boolean): boolean {
    return MIRRORED_SETTINGS.some(({ setting }) => affects(setting));
}
