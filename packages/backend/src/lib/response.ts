import type { APIGatewayProxyResultV2 } from 'aws-lambda';

const MAX_ERROR_MESSAGE_LENGTH = 255;

/**
 * Strips stack traces and internal service names from error messages.
 * Removes patterns like "at Function...", "at Object...", AWS service names, etc.
 */
function sanitizeErrorMessage(message: string): string {
  // Remove stack trace lines (lines starting with "at ")
  let sanitized = message
    .split('\n')
    .filter((line) => !line.trim().startsWith('at '))
    .join(' ')
    .trim();

  // Remove internal AWS service names (e.g., DynamoDB, Lambda, etc.)
  sanitized = sanitized.replace(
    /\b(DynamoDB|Lambda|S3|SQS|SNS|CloudWatch|APIGateway|aws-sdk)\b/gi,
    ''
  );

  // Collapse multiple spaces
  sanitized = sanitized.replace(/\s{2,}/g, ' ').trim();

  // Truncate to 255 characters
  if (sanitized.length > MAX_ERROR_MESSAGE_LENGTH) {
    sanitized = sanitized.substring(0, MAX_ERROR_MESSAGE_LENGTH);
  }

  return sanitized;
}

/**
 * Creates a successful API response with consistent format.
 *
 * @param data - The response payload
 * @param statusCode - HTTP status code (default: 200, use 201 for resource creation)
 * @returns APIGatewayProxyResultV2 with { success: true, data }
 */
export function successResponse(
  data: unknown,
  statusCode: number = 200
): APIGatewayProxyResultV2 {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ success: true, data }),
  };
}

/**
 * Creates an error API response with consistent format.
 * Sanitizes the error message by stripping stack traces and internal names,
 * and truncates to 255 characters maximum.
 *
 * @param message - The error message to include in the response
 * @param statusCode - HTTP status code (e.g., 400, 404, 500)
 * @returns APIGatewayProxyResultV2 with { success: false, error: message }
 */
export function errorResponse(
  message: string,
  statusCode: number
): APIGatewayProxyResultV2 {
  const sanitizedMessage = sanitizeErrorMessage(message);

  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ success: false, error: sanitizedMessage }),
  };
}
