export interface ApiResponse {
  statusCode: number;
  headers: { 'Content-Type': string };
  body: string;
}

export interface SuccessBody<T> {
  success: true;
  data: T;
}

export interface ErrorBody {
  success: false;
  error: string;
}

const MAX_ERROR_LENGTH = 500;

export function successResponse<T>(statusCode: number, data: T): ApiResponse {
  const body: SuccessBody<T> = {
    success: true,
    data,
  };

  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export function errorResponse(statusCode: number, message: string): ApiResponse {
  const truncatedMessage = message.length > MAX_ERROR_LENGTH
    ? message.slice(0, MAX_ERROR_LENGTH)
    : message;

  const body: ErrorBody = {
    success: false,
    error: truncatedMessage,
  };

  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}
