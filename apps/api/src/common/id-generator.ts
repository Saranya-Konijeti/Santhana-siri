const checkCharacters = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function calculateCheckCharacter(value: string): string {
  const alphanumeric = value.replace(/[^0-9A-Z]/g, '');
  const sum = [...alphanumeric].reduce((total, character) => {
    return total + character.charCodeAt(0);
  }, 0);
  return checkCharacters[sum % checkCharacters.length];
}

/** Generates a sequenced couple ID with a check character. */
export function generateCoupleId(
  sequence: number,
  year = new Date().getUTCFullYear(),
): string {
  const paddedSequence = String(sequence).padStart(6, '0');
  const check = calculateCheckCharacter(`SLWG${year}${paddedSequence}`);
  return `SL-WG-${year}-${paddedSequence}-${check}`;
}

/** Generates a sequenced person ID with a check character. */
export function generatePersonId(
  sequence: number,
  year = new Date().getUTCFullYear(),
): string {
  const paddedSequence = String(sequence).padStart(6, '0');
  const check = calculateCheckCharacter(`SLPWG${year}${paddedSequence}`);
  return `SLP-WG-${year}-${paddedSequence}-${check}`;
}
