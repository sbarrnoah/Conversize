/**
 * E2EE Encryption Service using Web Crypto API
 * Implements ECDH for key exchange and AES-GCM for message encryption.
 */

async function getCryptoKey(uid: string) {
  // In a real app, we'd store the private key in IndexedDB
  // For this demo, we'll store it in localStorage (less secure but easier for turnover)
  const stored = localStorage.getItem(`conversize_key_${uid}`);
  if (stored) {
    const { publicKey, privateKey } = JSON.parse(stored);
    return {
      publicKey: await crypto.subtle.importKey('jwk', publicKey, { name: 'ECDH', namedCurve: 'P-256' }, true, []),
      privateKey: await crypto.subtle.importKey('jwk', privateKey, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']),
      jwk: publicKey
    };
  }

  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey']
  );

  const publicKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  const privateKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);

  localStorage.setItem(`conversize_key_${uid}`, JSON.stringify({ publicKey: publicKeyJwk, privateKey: privateKeyJwk }));
  
  return { publicKey: keyPair.publicKey, privateKey: keyPair.privateKey, jwk: publicKeyJwk };
}

async function deriveSecret(privateKey: CryptoKey, publicKey: CryptoKey) {
  return await crypto.subtle.deriveKey(
    { name: 'ECDH', public: publicKey },
    privateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function initUserKeys(uid: string) {
  const keys = await getCryptoKey(uid);
  return keys;
}

export async function encryptMessage(text: string, recipientPublicKeyJwk: any, myPrivateKey: CryptoKey) {
  const recipientPublicKey = await crypto.subtle.importKey(
    'jwk',
    recipientPublicKeyJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    []
  );

  const sharedSecret = await deriveSecret(myPrivateKey, recipientPublicKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(text);

  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    sharedSecret,
    encoded
  );

  return {
    encryptedContent: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
    encryptionIv: btoa(String.fromCharCode(...iv))
  };
}

export async function decryptMessage(encryptedBase64: string, ivBase64: string, senderPublicKeyJwk: any, myPrivateKey: CryptoKey) {
  const senderPublicKey = await crypto.subtle.importKey(
    'jwk',
    senderPublicKeyJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    []
  );

  const sharedSecret = await deriveSecret(myPrivateKey, senderPublicKey);
  const iv = new Uint8Array(atob(ivBase64).split('').map(c => c.charCodeAt(0)));
  const data = new Uint8Array(atob(encryptedBase64).split('').map(c => c.charCodeAt(0)));

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    sharedSecret,
    data
  );

  return new TextDecoder().decode(decrypted);
}
