import type { APIGatewayProxyResultV2 } from 'aws-lambda';

const MAX_ERROR_MESSAGE_LENGTH = 255;

/**
 * Strips stack traces and internal service names from error messages.
 * Stack traces typically start with "    at " or contain file paths.
 */
function sanitizeErrorMessage(message: string): string {
  // Remove stack trace lines (lines starting with whitespace + "at ")
  const withoutStackTrace = message.split('\n')
    .filter(line => !line.match(/^\s+at\s/))
    .join(' ')
    .trim();

  // Remove AWS internal service names (e.g., DynamoDBClient, LambdaClient)
  const withoutServiceNames = withoutStackTrace.replace(
    /\b(DynamoDB|Lambda|S3|SQS|SNS|CloudWatch|APIGateway|IAM)\w*/gi,
    '[service]'
  );

  // Truncate to max length
  if (withoutServiceNames.length > MAX_ERROR_MESSAGE_LENGTH) {
    return withoutServiceNames.substring(0, MAX_ERROR_MESSAGE_LENGTH);
  }

  return withoutServiceNames;
}

/**
 * Creates a success response with the standard format { success: true, data }.
 * @param data - The response payload
 * @param statusCode - HTTP status code (default: 200, use 201 for creation)
 */
export function successResponse(data: unknown, statusCode: number = 200): APIGatewayProxyResultV2 {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ success: true, data }),
  };
}

/**
 * Creates an error response with the standard format { success: false, error: message }.
 * Error messages are sanitized: stack traces are stripped, internal service names removed,
 * and the message is truncated to 255 characters.
 * @param message - The error message to include
 * @param statusCode - HTTP status code (e.g., 400, 404, 500)
 */
export function errorResponse(message: string, statusCode: number): APIGatewayProxyResultV2 {
  const sanitizedMessage = sanitizeErrorMessage(message);

  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ success: false, error: sanitizedMessage }),
  };
}
