import { randomBytes } from 'node:crypto'

const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function pick(alphabet: string, length: number): string {
  const bytes = randomBytes(length)
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')
}

export function createPassword(): string {
  return pick(PASSWORD_ALPHABET, 12)
}

export function createInviteCode(): string {
  return pick(INVITE_ALPHABET, 8)
}
