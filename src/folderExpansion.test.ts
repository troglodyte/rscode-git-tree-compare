import { describe, expect, it } from 'vitest';
import { DEFAULT_FOLDER_EXPANSION, folderItemOverride, forceFolders } from './folderExpansion';

describe('folderItemOverride', () => {
    it('leaves folders alone until Collapse All or Expand All is used', () => {
        expect(folderItemOverride(DEFAULT_FOLDER_EXPANSION, 'src/client')).toBeUndefined();
    });

    it('collapses folders with a fresh id after Collapse All', () => {
        const folderExpansion = forceFolders(DEFAULT_FOLDER_EXPANSION, 'collapsed');

        expect(folderItemOverride(folderExpansion, 'src/client')).toEqual({ collapsed: true, id: 'src/client#c1' });
    });

    it('expands folders with a fresh id after Expand All follows Collapse All', () => {
        const folderExpansion = forceFolders(forceFolders(DEFAULT_FOLDER_EXPANSION, 'collapsed'), 'expanded');

        expect(folderItemOverride(folderExpansion, 'src/client')).toEqual({ collapsed: false, id: 'src/client#e2' });
    });

    it('gives a new id each time the same action repeats, so the tree redraws again', () => {
        const onceExpanded = forceFolders(DEFAULT_FOLDER_EXPANSION, 'expanded');
        const twiceExpanded = forceFolders(onceExpanded, 'expanded');

        expect(folderItemOverride(twiceExpanded, 'src')?.id).not.toBe(folderItemOverride(onceExpanded, 'src')?.id);
    });
});
