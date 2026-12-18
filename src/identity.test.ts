import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = join(__dirname, '..');
const manifest: unknown = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));

describe('fork identity', () => {
    it('publishes under the fork identity', () => {
        expect(manifest).toMatchObject({
            name: 'rscode-git-tree-compare',
            displayName: 'Git Tree Compare for RSCode',
            publisher: 'troglodyte',
            version: '0.1.0',
            repository: { url: 'https://github.com/troglodyte/rscode-git-tree-compare.git' },
        });
    });

    it('ships no third-party artwork credit file', () => {
        expect(existsSync(join(repoRoot, 'resources', 'README'))).toBe(false);
    });

    it('keeps the upstream licence notices', () => {
        expect(readFileSync(join(repoRoot, 'LICENSE'), 'utf8')).toContain('Copyright (c) 2017 Maik Riechert');
        expect(existsSync(join(repoRoot, 'ThirdPartyNotices.txt'))).toBe(true);
    });
});
