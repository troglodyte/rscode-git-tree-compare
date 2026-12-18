// Collapse All and Expand All force every folder into one state. The tree view
// only re-applies a collapsible state to items it has not seen, so each forced
// state gets a new generation, which is appended to the folder ids.

export type ForcedFolderState = 'collapsed' | 'expanded';

export type FolderExpansion =
    | { readonly mode: 'default' }
    | { readonly mode: ForcedFolderState; readonly generation: number };

export interface FolderItemOverride {
    readonly collapsed: boolean;
    readonly id: string;
}

export const DEFAULT_FOLDER_EXPANSION: FolderExpansion = { mode: 'default' };

export function forceFolders(current: FolderExpansion, state: ForcedFolderState): FolderExpansion {
    const previousGeneration = current.mode === 'default' ? 0 : current.generation;
    return { mode: state, generation: previousGeneration + 1 };
}

export function folderItemOverride(folderExpansion: FolderExpansion, folderId: string): FolderItemOverride | undefined {
    if (folderExpansion.mode === 'default') {
        return undefined;
    }
    const isCollapsed = folderExpansion.mode === 'collapsed';
    return {
        collapsed: isCollapsed,
        id: `${folderId}#${isCollapsed ? 'c' : 'e'}${folderExpansion.generation}`,
    };
}
