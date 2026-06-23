import { successResponse, errorResponse } from '../../src/lib/response';
import type { APIGatewayProxyStructuredResultV2 } from 'aws-lambda';

function asStructured(result: unknown): APIGatewayProxyStructuredResultV2 {
  return result as APIGatewayProxyStructuredResultV2;
}

describe('Response Builder', () => {
  describe('successResponse', () => {
    it('returns status 200 by default', () => {
      const result = asStructured(successResponse({ id: '123' }));
      expect(result.statusCode).toBe(200);
    });

    it('returns status 201 when specified', () => {
      const result = asStructured(successResponse({ id: '123' }, 201));
      expect(result.statusCode).toBe(201);
    });

    it('wraps data in { success: true, data } format', () => {
      const data = { id: '123', name: 'Test Order' };
      const result = asStructured(successResponse(data));
      const body = JSON.parse(result.body as string);
      expect(body).toEqual({ success: true, data });
    });

    it('includes Content-Type application/json header', () => {
      const result = asStructured(successResponse({}));
      expect(result.headers).toEqual(
        expect.objectContaining({ 'Content-Type': 'application/json' })
      );
    });

    it('handles null data', () => {
      const result = asStructured(successResponse(null));
      const body = JSON.parse(result.body as string);
      expect(body).toEqual({ success: true, data: null });
    });

    it('handles array data', () => {
      const data = [{ id: '1' }, { id: '2' }];
      const result = asStructured(successResponse(data));
      const body = JSON.parse(result.body as string);
      expect(body).toEqual({ success: true, data });
    });
  });

  describe('errorResponse', () => {
    it('returns the specified status code', () => {
      const result = asStructured(errorResponse('Not found', 404));
      expect(result.statusCode).toBe(404);
    });

    it('wraps message in { success: false, error } format', () => {
      const result = asStructured(errorResponse('Something failed', 500));
      const body = JSON.parse(result.body as string);
      expect(body).toEqual({ success: false, error: 'Something failed' });
    });

    it('includes Content-Type application/json header', () => {
      const result = asStructured(errorResponse('Error', 400));
      expect(result.headers).toEqual(
        expect.objectContaining({ 'Content-Type': 'application/json' })
      );
    });

    it('truncates messages longer than 255 characters', () => {
      const longMessage = 'a'.repeat(300);
      const result = asStructured(errorResponse(longMessage, 400));
      const body = JSON.parse(result.body as string);
      expect(body.error.length).toBeLessThanOrEqual(255);
    });

    it('strips stack traces from error messages', () => {
      const messageWithStack = `Error occurred\n    at Function.handler (/var/task/index.js:10:5)\n    at Object.invoke (/var/runtime/index.js:20:10)`;
      const result = asStructured(errorResponse(messageWithStack, 500));
      const body = JSON.parse(result.body as string);
      expect(body.error).not.toContain('at Function');
      expect(body.error).not.toContain('at Object');
      expect(body.error).toContain('Error occurred');
    });

    it('strips internal AWS service names from error messages', () => {
      const message = 'DynamoDB connection failed for Lambda function';
      const result = asStructured(errorResponse(message, 500));
      const body = JSON.parse(result.body as string);
      expect(body.error).not.toContain('DynamoDB');
      expect(body.error).not.toContain('Lambda');
    });

    it('handles empty string message', () => {
      const result = asStructured(errorResponse('', 500));
      const body = JSON.parse(result.body as string);
      expect(body.success).toBe(false);
      expect(body.error).toBe('');
    });

    it('returns 400 for validation errors', () => {
      const result = asStructured(errorResponse('Campos inválidos: customerName', 400));
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body as string);
      expect(body.error).toBe('Campos inválidos: customerName');
    });

    it('returns 500 for internal server errors', () => {
      const result = asStructured(errorResponse('Error interno del servidor', 500));
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body as string);
      expect(body.error).toBe('Error interno del servidor');
    });
  });
});
