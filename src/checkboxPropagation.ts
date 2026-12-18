// Checking a collapsed folder reports only the folder: its file rows were never
// loaded, so the tree cannot report them. The folder's state is applied to every
// changed file below it, so hide-checked removes the folder straight away.

export interface ChangedFile {
    readonly dstAbsPath: string;
}

export function filePathsUnderFolder(
    filesByFolder: ReadonlyMap<string, readonly ChangedFile[]>,
    folderPath: string,
    separator: string,
): readonly string[] {
    return [...filesByFolder.entries()]
        .filter(([path]) => path === folderPath || path.startsWith(folderPath + separator))
        .flatMap(([, files]) => files.map((file) => file.dstAbsPath));
}
