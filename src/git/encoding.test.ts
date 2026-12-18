import { describe, expect, it } from 'vitest';
import { detectEncoding } from './encoding';

// Characterization tests: they pin what detection returned on jschardet 3.0.0,
// so the upgrade to 4.x (0BSD) cannot change behaviour unnoticed.
describe('detectEncoding', () => {
    it('detects a UTF-8 byte order mark', () => {
        expect(detectEncoding(Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), Buffer.from('hello')]))).toBe('utf8');
    });

    it('detects a UTF-16 big-endian byte order mark', () => {
        expect(detectEncoding(Buffer.from([0xFE, 0xFF, 0x00, 0x68]))).toBe('utf16be');
    });

    it('ignores plain ASCII', () => {
        expect(detectEncoding(Buffer.from('just some ascii text'))).toBeNull();
    });

    it('detects Windows-1252 text', () => {
        const windows1252Text = Buffer.from('Café crème brûlée, naïve façade à la française. '.repeat(8), 'latin1');

        expect(detectEncoding(windows1252Text)).toBe('windows1252');
    });
});
