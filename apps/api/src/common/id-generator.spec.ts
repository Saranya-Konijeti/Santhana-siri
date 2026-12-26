import { generateCoupleId, generatePersonId } from './id-generator';

describe('programme ID generators', () => {
  it('creates check-character couple IDs in the documented format', () => {
    expect(generateCoupleId(123, 2026)).toMatch(/^SL-WG-2026-000123-[0-9A-Z]$/);
  });

  it('creates independently sequenced person IDs', () => {
    expect(generatePersonId(123, 2026)).toMatch(
      /^SLP-WG-2026-000123-[0-9A-Z]$/,
    );
  });

  it('pads sequence values and distinguishes later sequences', () => {
    expect(generateCoupleId(124, 2026)).not.toBe(generateCoupleId(123, 2026));
  });
});
