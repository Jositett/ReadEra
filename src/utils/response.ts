/**
 * Response Utility Functions
 * Handles standardized API responses and formatting
 */

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
  meta?: {
    timestamp: string;
    requestId?: string;
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface PaginationOptions {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> extends APIResponse<T[]> {
  meta: {
    timestamp: string;
    requestId?: string;
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

/**
 * Create a success response
 */
export function successResponse<T>(
  data: T,
  message?: string,
  requestId?: string,
): APIResponse<T> {
  return {
    success: true,
    data,
    message,
    meta: {
      timestamp: new Date().toISOString(),
      requestId,
    },
  };
}

/**
 * Create an error response
 */
export function errorResponse(
  message: string,
  errors?: string[],
  requestId?: string,
): APIResponse {
  return {
    success: false,
    message,
    errors,
    meta: {
      timestamp: new Date().toISOString(),
      requestId,
    },
  };
}

/**
 * Create a paginated response
 */
export function paginatedResponse<T>(
  data: T[],
  total: number,
  options: PaginationOptions,
  requestId?: string,
): PaginatedResponse<T> {
  const page = options.page || 1;
  const limit = options.limit || 10;
  const totalPages = Math.ceil(total / limit);

  return {
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      requestId,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    },
  };
}

/**
 * Create a validation error response
 */
export function validationErrorResponse(
  errors: string[],
  requestId?: string,
): APIResponse {
  return errorResponse("Validation failed", errors, requestId);
}

/**
 * Create a not found response
 */
export function notFoundResponse(
  resource: string,
  requestId?: string,
): APIResponse {
  return errorResponse(`${resource} not found`, undefined, requestId);
}

/**
 * Create an unauthorized response
 */
export function unauthorizedResponse(requestId?: string): APIResponse {
  return errorResponse("Unauthorized access", undefined, requestId);
}

/**
 * Create a forbidden response
 */
export function forbiddenResponse(requestId?: string): APIResponse {
  return errorResponse("Access forbidden", undefined, requestId);
}

/**
 * Format user data for API response (remove sensitive information)
 */
export function formatUserResponse(user: any) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

/**
 * Format multiple users for API response
 */
export function formatUsersResponse(users: any[]) {
  return users.map(formatUserResponse);
}

/**
 * Get pagination options from request query
 */
export function getPaginationOptions(query: any): PaginationOptions {
  const page = parseInt(query.page as string) || 1;
  const limit = parseInt(query.limit as string) || 10;

  // Ensure reasonable limits
  const maxLimit = 100;
  const safeLimit = Math.min(limit, maxLimit);
  const safePage = Math.max(1, page);

  return {
    page: safePage,
    limit: safeLimit,
  };
}

/**
 * Calculate pagination metadata
 */
export function calculatePaginationMeta(
  total: number,
  options: PaginationOptions,
) {
  const page = options.page || 1;
  const limit = options.limit || 10;
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}
