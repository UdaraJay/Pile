import settings from 'electron-settings';
import { safeStorage } from 'electron';

// Encryption is not available on every system (see issue #111). Checking it
// at import time and throwing prevents the app from starting at all, so check
// on use instead and simply disable API key storage when it is unavailable.
const canEncrypt = () => {
  try {
    return safeStorage.isEncryptionAvailable();
  } catch (error) {
    return false;
  }
};

export async function getKey(): Promise<string | null> {
  if (!canEncrypt()) return null;
  try {
    const encryptedKey = await settings.get('aiKey');
    if (!encryptedKey || typeof encryptedKey !== 'string') return null;
    return safeStorage.decryptString(Buffer.from(encryptedKey, 'base64'));
  } catch (error) {
    console.error('Error retrieving AI key:', error);
    return null;
  }
}

export async function setKey(secretKey: string): Promise<boolean> {
  if (!canEncrypt()) {
    console.warn(
      'Encryption is not available on this system. API key was not stored.'
    );
    return false;
  }
  try {
    const encryptedKey = safeStorage.encryptString(secretKey);
    await settings.set('aiKey', encryptedKey.toString('base64'));
    return true;
  } catch (error) {
    console.error('Error setting AI key:', error);
    return false;
  }
}

export async function deleteKey(): Promise<boolean> {
  try {
    await settings.unset('aiKey');
    return true;
  } catch (error) {
    console.error('Error deleting AI key:', error);
    return false;
  }
}
