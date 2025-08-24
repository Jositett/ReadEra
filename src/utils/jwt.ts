import jwt from "jsonwebtoken";

/**
 * JWT Utility Functions
 * Handles JWT token generation and validation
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

/**
 * Generate JWT access token
 */
export function generateAccessToken(payload: JWTPayload): string {
  const secret = process.env.JWT_SECRET || "your-secret-key";
  const expiresIn = process.env.JWT_EXPIRES_IN || "1h";

  return jwt.sign(payload, secret, {
    expiresIn,
    issuer: "readera",
    audience: "readera-users",
  } as jwt.SignOptions);
}

/**
 * Generate JWT refresh token
 */
export function generateRefreshToken(payload: JWTPayload): string {
  const secret =
    process.env.JWT_REFRESH_SECRET ||
    process.env.JWT_SECRET ||
    "your-secret-key";
  const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || "7d";

  return jwt.sign(
    {
      ...payload,
      type: "refresh",
    },
    secret,
    {
      expiresIn,
      issuer: "readera",
      audience: "readera-users",
    } as jwt.SignOptions,
  );
}

/**
 * Generate both access and refresh tokens
 */
export function generateTokenPair(payload: JWTPayload): TokenPair {
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
}

/**
 * Verify JWT token
 */
export function verifyToken(token: string, isRefresh = false): JWTPayload {
  const secret = isRefresh
    ? process.env.JWT_REFRESH_SECRET ||
      process.env.JWT_SECRET ||
      "your-secret-key"
    : process.env.JWT_SECRET || "your-secret-key";

  try {
    const options: jwt.VerifyOptions = {
      issuer: "readera",
      audience: "readera-users",
    };

    const decoded = jwt.verify(token, secret, options) as JWTPayload;

    // For refresh tokens, verify the type
    if (isRefresh && (decoded as any).type !== "refresh") {
      throw new Error("Invalid token type");
    }

    return decoded;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error("Invalid token");
    } else if (error instanceof jwt.TokenExpiredError) {
      throw new Error("Token expired");
    } else {
      throw new Error("Token verification failed");
    }
  }
}

/**
 * Refresh access token using refresh token
 */
export function refreshAccessToken(refreshToken: string): string {
  const payload = verifyToken(refreshToken, true);

  // Generate new access token with the same payload (without type)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { type, ...accessPayload } = payload as any;

  return generateAccessToken(accessPayload);
}

/**
 * Extract token from Authorization header
 */
export function extractTokenFromHeader(authHeader: string): string | null {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  return authHeader.substring(7); // Remove 'Bearer ' prefix
}

/**
 * Generate secure random token for password reset, etc.
 */
export function generateSecureToken(length = 32): string {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const crypto = require("crypto");
  return crypto.randomBytes(length).toString("hex");
}
