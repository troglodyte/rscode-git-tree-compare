import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIRRORED_SETTINGS } from './contextKeys';

const manifest: unknown = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'));

const collectWhenClauses = (node: unknown): readonly string[] => {
    if (Array.isArray(node)) {
        return node.flatMap(collectWhenClauses);
    }
    if (node === null || typeof node !== 'object') {
        return [];
    }
    return Object.entries(node).flatMap(([key, value]) =>
        key === 'when' && typeof value === 'string' ? [value] : collectWhenClauses(value));
};

const contributes = (manifest as { contributes: unknown }).contributes;
const whenClauses = collectWhenClauses(contributes);

describe('package.json activation', () => {
    it('activates at startup, since the view stays hidden until activate() sets its context keys', () => {
        expect((manifest as { activationEvents?: unknown }).activationEvents).toContain('onStartupFinished');
    });
});

describe('package.json when clauses', () => {
    it('has no when clause that reads config.*', () => {
        expect(whenClauses.filter((clause) => clause.includes('config.'))).toEqual([]);
    });

    it('only references mirrored context keys', () => {
        const mirroredSettingIds = MIRRORED_SETTINGS.map(({ setting }) => setting);
        const referencedSettingIds = whenClauses.flatMap((clause) =>
            [...clause.matchAll(/gitTreeCompare\.cfg\.([\w.]+)/g)].map((match) => match[1]));

        expect(referencedSettingIds.filter((settingId) => !mirroredSettingIds.includes(settingId))).toEqual([]);
    });
});
