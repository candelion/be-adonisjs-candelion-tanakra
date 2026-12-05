import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import env from '#start/env'
import TanakraException from '#exceptions/tanakra_exception'

const ALGORITHM = 'aes-256-gcm'
const KEY_BYTES = 32
const IV_BYTES = 12

export interface EncryptedDocument {
  ciphertext: Buffer
  iv: string
  tag: string
  checksumSha256: string
}

function encryptionKey(): Buffer {
  const raw = env.get('DOCUMENT_ENCRYPTION_KEY')?.trim()

  if (!raw) {
    throw new TanakraException('messages.documents.encryption_key_missing', {
      status: 500,
      code: 'E_DOCUMENT_KEY_MISSING',
    })
  }

  const key = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64')

  if (key.length !== KEY_BYTES) {
    throw new TanakraException('messages.documents.encryption_key_invalid', {
      status: 500,
      code: 'E_DOCUMENT_KEY_INVALID',
    })
  }

  return key
}

/**
 * Mengenkripsi berkas dokumen dengan AES-256-GCM.
 *
 * Checksum dihitung dari berkas asli agar kerusakan data dapat dideteksi
 * setelah dekripsi.
 */
export function encryptDocument(plain: Buffer): EncryptedDocument {
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv)
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()])

  return {
    ciphertext,
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    checksumSha256: createHash('sha256').update(plain).digest('hex'),
  }
}

/**
 * Mendekripsi dan memverifikasi berkas dokumen. Tag GCM yang tidak cocok
 * (misalnya kunci salah atau data diubah) ditolak sebelum data dipakai.
 */
export function decryptDocument(
  ciphertext: Buffer,
  iv: string,
  tag: string,
  expectedChecksum: string
): Buffer {
  const key = encryptionKey()
  let plain: Buffer

  try {
    const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(iv, 'base64'))
    decipher.setAuthTag(Buffer.from(tag, 'base64'))
    plain = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  } catch {
    throw new TanakraException('messages.documents.decrypt_failed', {
      status: 500,
      code: 'E_DOCUMENT_DECRYPT_FAILED',
    })
  }

  const checksum = createHash('sha256').update(plain).digest('hex')
  if (checksum !== expectedChecksum) {
    throw new TanakraException('messages.documents.checksum_failed', {
      status: 500,
      code: 'E_DOCUMENT_CHECKSUM_FAILED',
    })
  }

  return plain
}
