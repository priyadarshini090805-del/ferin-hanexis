import crypto from 'crypto';

/**
 * Authenticated encryption for stored credentials (integration tokens, etc.).
 * - AES-256-GCM (confidentiality + integrity via auth tag) with a SHA-256
 *   KDF-derived 32-byte key from ENCRYPTION_KEY (no naive truncation).
 * - Backward-compatible: decrypt() still reads legacy AES-256-CBC payloads
 *   (`iv:ciphertext`) written before this upgrade, using the old key derivation.
 */
export class CryptoService {
  private static gcmKey: Buffer | null = null;
  private static cbcKey: Buffer | null = null;

  private static key(): Buffer {
    if (!this.gcmKey) {
      const k = process.env.ENCRYPTION_KEY;
      if (!k) throw new Error('ENCRYPTION_KEY environment variable is required for credential encryption');
      if (k.length < 32) throw new Error('ENCRYPTION_KEY must be at least 32 characters long');
      this.gcmKey = crypto.createHash('sha256').update(k).digest(); // 32 bytes
    }
    return this.gcmKey;
  }

  private static legacyKey(): Buffer {
    if (!this.cbcKey) this.cbcKey = Buffer.from((process.env.ENCRYPTION_KEY || '').slice(0, 32));
    return this.cbcKey;
  }

  static encrypt(plaintext: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.key(), iv);
    let enc = cipher.update(plaintext, 'utf8', 'hex');
    enc += cipher.final('hex');
    const tag = cipher.getAuthTag().toString('hex');
    return `gcm:${iv.toString('hex')}:${tag}:${enc}`;
  }

  static decrypt(payload: string): string {
    if (payload.startsWith('gcm:')) {
      const [, ivHex, tagHex, encHex] = payload.split(':');
      if (!ivHex || !tagHex || !encHex) throw new Error('Invalid encrypted format');
      const decipher = crypto.createDecipheriv('aes-256-gcm', this.key(), Buffer.from(ivHex, 'hex'));
      decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
      let dec = decipher.update(encHex, 'hex', 'utf8');
      dec += decipher.final('utf8');
      return dec;
    }
    // Legacy AES-256-CBC payloads: iv:ciphertext
    const [ivHex, encHex] = payload.split(':');
    if (!ivHex || !encHex) throw new Error('Invalid encrypted format');
    const decipher = crypto.createDecipheriv('aes-256-cbc', this.legacyKey(), Buffer.from(ivHex, 'hex'));
    let dec = decipher.update(encHex, 'hex', 'utf8');
    dec += decipher.final('utf8');
    return dec;
  }

  static generateSecureToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  static generateOAuthState(): string { return this.generateSecureToken(16); }
  static generateRefreshToken(): string { return this.generateSecureToken(32); }
}
