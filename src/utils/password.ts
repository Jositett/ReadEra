import bcrypt from "bcryptjs";

/**
 * Password Utility Functions
 * Handles password hashing, verification, and validation
 */

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Hash a plain text password
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || "12");
  return await bcrypt.hash(password, saltRounds);
}

/**
 * Verify a password against its hash
 */
export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash);
  } catch (error) {
    return false;
  }
}

/**
 * Validate password strength
 */
export function validatePasswordStrength(
  password: string,
): PasswordValidationResult {
  const errors: string[] = [];
  const minLength = 8;
  const maxLength = 128;

  // Length check
  if (password.length < minLength) {
    errors.push(`Password must be at least ${minLength} characters long`);
  }

  if (password.length > maxLength) {
    errors.push(`Password must be less than ${maxLength} characters long`);
  }

  // Character type checks
  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChars = /[!@#$%^&*()_+\-=[\]{}|;:'"\\,.<>/?]/.test(password);

  if (!hasLowercase) {
    errors.push("Password must contain at least one lowercase letter");
  }

  if (!hasUppercase) {
    errors.push("Password must contain at least one uppercase letter");
  }

  if (!hasNumbers) {
    errors.push("Password must contain at least one number");
  }

  if (!hasSpecialChars) {
    errors.push("Password must contain at least one special character");
  }

  // Common password check
  const commonPasswords = [
    "password",
    "123456",
    "123456789",
    "qwerty",
    "abc123",
    "password123",
    "admin",
    "letmein",
    "welcome",
    "monkey",
    "dragon",
    "master",
    "sunshine",
    "password1",
    "123123",
  ];

  if (commonPasswords.includes(password.toLowerCase())) {
    errors.push("Password is too common");
  }

  // Sequential characters check
  const hasSequentialChars =
    /(?:012|123|234|345|456|567|678|789|890|abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz)/i.test(
      password,
    );

  if (hasSequentialChars) {
    errors.push("Password should not contain sequential characters");
  }

  // Repeated characters check
  const hasRepeatedChars = /(.)\1{2,}/.test(password);
  if (hasRepeatedChars) {
    errors.push("Password should not contain repeated characters");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Generate a secure random password
 */
export function generateSecurePassword(length = 16): string {
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const numbers = "0123456789";
  const special = "!@#$%^&*()_+-=[]{}|;:,.<>?";

  const allChars = lowercase + uppercase + numbers + special;
  let password = "";

  // Ensure at least one character from each category
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += special[Math.floor(Math.random() * special.length)];

  // Fill the rest with random characters
  for (let i = password.length; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }

  // Shuffle the password
  return password
    .split("")
    .sort(() => Math.random() - 0.5)
    .join("");
}

/**
 * Check if password needs rehashing (for migration purposes)
 */
export async function needsRehash(hash: string): Promise<boolean> {
  try {
    // Check if the hash uses the current number of salt rounds
    const currentSaltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || "12");
    const hashSaltRounds = bcrypt.getRounds(hash);

    return hashSaltRounds < currentSaltRounds;
  } catch (error) {
    return false;
  }
}
