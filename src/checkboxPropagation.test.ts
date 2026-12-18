import { describe, expect, it } from 'vitest';
import { filePathsUnderFolder } from './checkboxPropagation';

const filesByFolder = new Map([
    ['/repo/src', [{ dstAbsPath: '/repo/src/index.ts' }]],
    ['/repo/src/client', [{ dstAbsPath: '/repo/src/client/api.ts' }, { dstAbsPath: '/repo/src/client/api.spec.ts' }]],
    ['/repo/src/clientX', [{ dstAbsPath: '/repo/src/clientX/other.ts' }]],
    ['/repo/docs', [{ dstAbsPath: '/repo/docs/readme.md' }]],
]);

describe('filePathsUnderFolder', () => {
    it('returns the files directly in the folder and in every folder below it', () => {
        expect(filePathsUnderFolder(filesByFolder, '/repo/src', '/')).toEqual([
            '/repo/src/index.ts', '/repo/src/client/api.ts', '/repo/src/client/api.spec.ts', '/repo/src/clientX/other.ts',
        ]);
    });

    it('does not treat a sibling folder that shares a name prefix as a child', () => {
        expect(filePathsUnderFolder(filesByFolder, '/repo/src/client', '/')).toEqual([
            '/repo/src/client/api.ts', '/repo/src/client/api.spec.ts',
        ]);
    });

    it('returns nothing for a folder with no changed files', () => {
        expect(filePathsUnderFolder(filesByFolder, '/repo/assets', '/')).toEqual([]);
    });
});
