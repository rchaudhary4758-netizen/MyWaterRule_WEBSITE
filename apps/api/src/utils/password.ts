import bcrypt from 'bcryptjs';

const BCRYPT_SALT_ROUNDS = 12;

// Precomputed dummy hash used when a user is not found during login
// to reduce timing differences between unknown emails and wrong passwords.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('invalid-timing-equalizer-placeholder', 10);

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string | null | undefined,
): Promise<boolean> {
  if (!passwordHash) {
    await bcrypt.compare(plainPassword, DUMMY_PASSWORD_HASH);
    return false;
  }

  return bcrypt.compare(plainPassword, passwordHash);
}
