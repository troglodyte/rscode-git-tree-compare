// RSCode has no multi-file diff editor, so "Open All Changes" opens one diff
// tab per file and asks first when that would be a lot of tabs.

export const OPEN_ALL_CONFIRM_THRESHOLD = 20;

export function needsOpenAllConfirmation(fileCount: number): boolean {
    return fileCount > OPEN_ALL_CONFIRM_THRESHOLD;
}
