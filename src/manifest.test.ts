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

describe('package.json removed features', () => {
    it('has no GitHub pull request comparison or its API client', () => {
        const manifestText = readFileSync(join(__dirname, '..', 'package.json'), 'utf8');

        expect(manifestText).not.toContain('compareGitHubPullRequest');
        expect(manifestText).not.toContain('@octokit/rest');
    });
});

describe('package.json activation', () => {
    it('activates at startup, since the view stays hidden until activate() sets its context keys', () => {
        expect((manifest as { activationEvents?: unknown }).activationEvents).toContain('onStartupFinished');
    });
});

describe('package.json item menus', () => {
    it('declares no action both inline and in the right-click menu for the same items', () => {
        // RSCode adds inline actions to the right-click menu, so declaring a command in
        // both places shows it twice there.
        const itemMenu = (contributes as { menus: Record<string, readonly { command?: string; when?: string; group?: string }[]> })
            .menus['view/item/context'];
        const isInline = (group: string | undefined) => group?.startsWith('inline') ?? false;
        const inlineActions = new Set(itemMenu.filter(({ group }) => isInline(group)).map(({ command, when }) => `${command}|${when}`));
        const duplicatedActions = itemMenu
            .filter(({ group }) => !isInline(group))
            .map(({ command, when }) => `${command}|${when}`)
            .filter((action) => inlineActions.has(action));

        expect(duplicatedActions).toEqual([]);
    });
});

describe('package.json title menu', () => {
    type MenuEntry = { command?: string; submenu?: string; when?: string; group?: string };
    const menus = (contributes as { menus: Record<string, readonly MenuEntry[]> }).menus;

    it('puts every main-view title action in the navigation group, since RSCode draws no overflow menu', () => {
        const overflowEntries = menus['view/title'].filter(({ when, group }) =>
            /view == gitTreeCompare(?!\w)/.test(when ?? '') && !(group ?? '').startsWith('navigation'));

        expect(overflowEntries).toEqual([]);
    });

    it('offers Expand All as a title button beside Collapse All', () => {
        const titleButtonCommands = menus['view/title']
            .filter(({ when, group }) => when === 'view == gitTreeCompare' && (group ?? '').startsWith('navigation'))
            .map(({ command }) => command);
        const commandDeclarations = (contributes as { commands: readonly { command: string; icon?: string }[] }).commands;

        expect(titleButtonCommands).toEqual(expect.arrayContaining(['gitTreeCompare.collapseAll', 'gitTreeCompare.expandAll']));
        expect(commandDeclarations).toContainEqual(expect.objectContaining({ command: 'gitTreeCompare.expandAll', icon: '$(expand-all)' }));
    });

    it('offers the former overflow actions from a More Actions title button', () => {
        expect(menus['view/title']).toContainEqual(expect.objectContaining({ submenu: 'gitTreeCompare.moreActions', when: 'view == gitTreeCompare' }));
        const moreActionCommands = menus['gitTreeCompare.moreActions'].map(({ command, submenu }) => command ?? submenu);

        expect(moreActionCommands).toEqual(expect.arrayContaining([
            'gitTreeCompare.changeBase', 'gitTreeCompare.changeWorktree', 'gitTreeCompare.searchChanges',
            'gitTreeCompare.switchToFullDiff', 'gitTreeCompare.showCheckboxes', 'gitTreeCompare.viewAndSort',
        ]));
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
