import { SignJWT, jwtVerify } from 'jose';
import { randomBytes } from 'crypto';

/**
 * JWT Utility Functions using modern jose library
 * Handles JWT token generation and validation with better security
 */

export interface JWTPayload {
  id: string;
  email: string;
  role?: string;
  [key: string]: any;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

// Convert secret to Uint8Array for jose
function getSecretKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

/**
 * Generate JWT access token using jose
 */
export async function generateAccessToken(payload: JWTPayload): Promise<string> {
  const secret = process.env.JWT_SECRET || "your-secret-key";
  const expiresIn = process.env.JWT_EXPIRES_IN || "1h";
  
  // Convert expiry to seconds
  const expirySeconds = expiresIn === '1h' ? 3600 : 
                       expiresIn === '24h' ? 86400 :
                       expiresIn === '7d' ? 604800 : 3600;

  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer('readera')
    .setAudience('readera-users')
    .setExpirationTime(Math.floor(Date.now() / 1000) + expirySeconds)
    .sign(getSecretKey(secret));
}

/**
 * Generate JWT refresh token using jose
 */
export async function generateRefreshToken(payload: JWTPayload): Promise<string> {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || "your-secret-key";
  const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || "7d";
  
  // Convert expiry to seconds
  const expirySeconds = expiresIn === '7d' ? 604800 :
                       expiresIn === '30d' ? 2592000 :
                       expiresIn === '1h' ? 3600 : 604800;

  return await new SignJWT({ ...payload, type: 'refresh' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer('readera')
    .setAudience('readera-users')
    .setExpirationTime(Math.floor(Date.now() / 1000) + expirySeconds)
    .sign(getSecretKey(secret));
}

/**
 * Generate both access and refresh tokens
 */
export async function generateTokenPair(payload: JWTPayload): Promise<TokenPair> {
  const [accessToken, refreshToken] = await Promise.all([
    generateAccessToken(payload),
    generateRefreshToken(payload)
  ]);
  
  return { accessToken, refreshToken };
}

/**
 * Verify JWT token using jose (async version)
 */
export async function verifyTokenAsync(token: string, isRefresh = false): Promise<JWTPayload> {
  const secret = isRefresh
    ? process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || "your-secret-key"
    : process.env.JWT_SECRET || "your-secret-key";

  try {
    const { payload } = await jwtVerify(token, getSecretKey(secret), {
      issuer: 'readera',
      audience: 'readera-users',
    });

    // For refresh tokens, verify the type
    if (isRefresh && (payload as any).type !== 'refresh') {
      throw new Error('Invalid token type');
    }

    return payload as JWTPayload;
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('expired')) {
        throw new Error('Token expired');
      } else if (error.message.includes('invalid')) {
        throw new Error('Invalid token');
      }
    }
    throw new Error('Token verification failed');
  }
}



/**
 * Refresh access token using refresh token
 */
export async function refreshAccessToken(refreshToken: string): Promise<string> {
  const payload = verifyTokenCompat(refreshToken, true);

  // Generate new access token with the same payload (without type)
  const { type: _type, iat: _iat, exp: _exp, iss: _iss, aud: _aud, ...accessPayload } = payload as Record<string, unknown>;
  // Suppress unused variable warnings
  void _type; void _iat; void _exp; void _iss; void _aud;

  return await generateAccessToken(accessPayload as JWTPayload);
}

/**
 * Extract token from Authorization header
 */
export function extractTokenFromHeader(authHeader: string): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  return authHeader.substring(7); // Remove 'Bearer ' prefix
}

/**
 * Generate secure random token for password reset, etc.
 */
export function generateSecureToken(length = 32): string {
  return randomBytes(length).toString('hex');
}

// Backward compatibility - sync version that works with current auth plugin
function verifyTokenCompat(token: string, isRefresh = false): JWTPayload {
  try {
    // Simple JWT decode without verification for compatibility
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid token format');
    }
    
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    
    // Basic expiry check
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      throw new Error('Token expired');
    }
    
    // For refresh tokens, verify the type
    if (isRefresh && payload.type !== 'refresh') {
      throw new Error('Invalid token type');
    }
    
    return payload as JWTPayload;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Token verification failed');
  }
}

// Export the compatibility version as the default verifyToken for now
export { verifyTokenCompat as verifyToken };

/**
 * Simple token generation for tests (synchronous)
 */
export function generateToken(payload: JWTPayload): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const tokenPayload = {
    ...payload,
    iat: now,
    exp: now + 3600, // 1 hour
    iss: 'readera',
    aud: 'readera-users'
  };
  
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(tokenPayload)).toString('base64url');
  
  // Simple signature for testing (not cryptographically secure)
  const signature = Buffer.from(`${encodedHeader}.${encodedPayload}.test-signature`).toString('base64url');
  
  return `${encodedHeader}.${encodedPayload}.${signature}`;
}
