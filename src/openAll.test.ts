import { describe, expect, it } from 'vitest';
import { needsOpenAllConfirmation } from './openAll';

describe('needsOpenAllConfirmation', () => {
    it('does not ask for 20 files', () => {
        expect(needsOpenAllConfirmation(20)).toBe(false);
    });

    it('asks for 21 files', () => {
        expect(needsOpenAllConfirmation(21)).toBe(true);
    });

    it('does not ask for 0 files', () => {
        expect(needsOpenAllConfirmation(0)).toBe(false);
    });
});
