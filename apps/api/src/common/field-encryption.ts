import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export type EncryptedPayload = {
  format: 'aes-256-gcm-v1';
  iv: string;
  authTag: string;
  ciphertext: string;
};

function decodeKey(encodedKey: string): Buffer {
  const key = Buffer.from(encodedKey, 'base64');
  if (key.length !== 32 || key.toString('base64') !== encodedKey) {
    throw new Error(
      'CASE_SHEET_ENCRYPTION_KEY must be a base64-encoded 32-byte key',
    );
  }
  return key;
}

export function encryptSensitiveJson(
  value: unknown,
  encodedKey: string,
): EncryptedPayload {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', decodeKey(encodedKey), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(value), 'utf8'),
    cipher.final(),
  ]);
  return {
    format: 'aes-256-gcm-v1',
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  };
}

export function decryptSensitiveJson(
  value: unknown,
  encodedKey: string,
): unknown {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Sensitive history has an invalid encrypted payload');
  }

  const envelope = value as Record<string, unknown>;
  if (
    envelope.format !== 'aes-256-gcm-v1' ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.authTag !== 'string' ||
    typeof envelope.ciphertext !== 'string'
  ) {
    throw new Error('Sensitive history has an unsupported encrypted payload');
  }

  const decipher = createDecipheriv(
    'aes-256-gcm',
    decodeKey(encodedKey),
    Buffer.from(envelope.iv, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(envelope.authTag, 'base64'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, 'base64')),
    decipher.final(),
  ]);
  return JSON.parse(plaintext.toString('utf8')) as unknown;
}
