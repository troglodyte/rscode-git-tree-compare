import { describe, expect, it } from 'vitest';
import { affectsMirroredSetting, contextKeyEntries, MIRRORED_SETTINGS } from './contextKeys';

describe('contextKeyEntries', () => {
    it('maps every mirrored setting to a prefixed context key with its configured value', () => {
        const configuredSettings: Record<string, unknown> = { 'git.enabled': false, 'gitTreeCompare.diffMode': 'full' };

        const entries = contextKeyEntries((setting) => configuredSettings[setting]);

        expect(entries).toHaveLength(MIRRORED_SETTINGS.length);
        expect(entries).toContainEqual({ key: 'gitTreeCompare.cfg.git.enabled', value: false });
        expect(entries).toContainEqual({ key: 'gitTreeCompare.cfg.gitTreeCompare.diffMode', value: 'full' });
    });

    it('uses the fallback when a setting reads as undefined', () => {
        const entries = contextKeyEntries(() => undefined);

        expect(entries).toContainEqual({ key: 'gitTreeCompare.cfg.git.enabled', value: true });
        expect(entries).toContainEqual({ key: 'gitTreeCompare.cfg.gitTreeCompare.diffMode', value: 'merge' });
        expect(entries).toContainEqual({ key: 'gitTreeCompare.cfg.gitTreeCompare.showCheckboxes', value: false });
    });
});

describe('affectsMirroredSetting', () => {
    it('is true when any mirrored setting changed', () => {
        expect(affectsMirroredSetting((setting) => setting === 'gitTreeCompare.showCheckboxes')).toBe(true);
    });

    it('is false for unrelated settings', () => {
        expect(affectsMirroredSetting((setting) => setting === 'editor.fontSize')).toBe(false);
    });
});
