import { Injectable } from '@nestjs/common';
import { AppConfig } from '../config/app.config';
import { decryptSecret, encryptSecret, type EncryptedPayload } from './utils/crypto.util';

/** Injectable façade over the AES-256-GCM helpers, bound to the app key. */
@Injectable()
export class CryptoService {
  constructor(private readonly config: AppConfig) {}

  encrypt(plaintext: string): EncryptedPayload {
    return encryptSecret(plaintext, this.config.get('SECRET_ENCRYPTION_KEY'));
  }

  decrypt(payload: EncryptedPayload): string {
    return decryptSecret(payload, this.config.get('SECRET_ENCRYPTION_KEY'));
  }
}
