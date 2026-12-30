// Prints a new random access key, like TF-XXXX-XXXX-XXXX-XXXX.
// Add it to ACCESS_KEYS (comma-separated) in .env and in Vercel, then share /curate/?key=<key>.
import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
const group = () => Array.from(crypto.randomBytes(4), (b) => ALPHABET[b % ALPHABET.length]).join('');
console.log(`TF-${group()}-${group()}-${group()}-${group()}`);
