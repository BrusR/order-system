import { APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { successResponse, errorResponse } from '../../src/lib/response';

describe('Response Builder', () => {
  describe('successResponse', () => {
    it('should return status 200 by default', () => {
      const result = successResponse({ id: '123' }) as APIGatewayProxyStructuredResultV2;
      expect(result.statusCode).toBe(200);
    });

    it('should return status 201 when specified', () => {
      const result = successResponse({ id: '123' }, 201) as APIGatewayProxyStructuredResultV2;
      expect(result.statusCode).toBe(201);
    });

    it('should include Content-Type application/json header', () => {
      const result = successResponse({ id: '123' }) as APIGatewayProxyStructuredResultV2;
      expect(result.headers).toEqual({ 'Content-Type': 'application/json' });
    });

    it('should wrap data in { success: true, data } format', () => {
      const data = { id: '123', name: 'test' };
      const result = successResponse(data) as APIGatewayProxyStructuredResultV2;
      const body = JSON.parse(result.body!);
      expect(body).toEqual({ success: true, data });
    });

    it('should handle null data', () => {
      const result = successResponse(null) as APIGatewayProxyStructuredResultV2;
      const body = JSON.parse(result.body!);
      expect(body).toEqual({ success: true, data: null });
    });

    it('should handle array data', () => {
      const data = [{ id: '1' }, { id: '2' }];
      const result = successResponse(data) as APIGatewayProxyStructuredResultV2;
      const body = JSON.parse(result.body!);
      expect(body).toEqual({ success: true, data });
    });
  });

  describe('errorResponse', () => {
    it('should return the specified status code', () => {
      const result = errorResponse('Not found', 404) as APIGatewayProxyStructuredResultV2;
      expect(result.statusCode).toBe(404);
    });

    it('should include Content-Type application/json header', () => {
      const result = errorResponse('Error', 400) as APIGatewayProxyStructuredResultV2;
      expect(result.headers).toEqual({ 'Content-Type': 'application/json' });
    });

    it('should wrap message in { success: false, error } format', () => {
      const result = errorResponse('Invalid input', 400) as APIGatewayProxyStructuredResultV2;
      const body = JSON.parse(result.body!);
      expect(body).toEqual({ success: false, error: 'Invalid input' });
    });

    it('should truncate error messages to 255 characters', () => {
      const longMessage = 'A'.repeat(300);
      const result = errorResponse(longMessage, 400) as APIGatewayProxyStructuredResultV2;
      const body = JSON.parse(result.body!);
      expect(body.error.length).toBeLessThanOrEqual(255);
    });

    it('should strip stack traces from error messages', () => {
      const messageWithStack = `Error occurred\n    at Function.handler (/var/task/index.js:10:5)\n    at Runtime.handleOnce (/var/runtime/index.js:20:10)`;
      const result = errorResponse(messageWithStack, 500) as APIGatewayProxyStructuredResultV2;
      const body = JSON.parse(result.body!);
      expect(body.error).not.toContain('at Function.handler');
      expect(body.error).not.toContain('at Runtime.handleOnce');
      expect(body.error).toContain('Error occurred');
    });

    it('should strip internal AWS service names from error messages', () => {
      const messageWithServiceNames = 'DynamoDBClient failed to connect';
      const result = errorResponse(messageWithServiceNames, 500) as APIGatewayProxyStructuredResultV2;
      const body = JSON.parse(result.body!);
      expect(body.error).not.toContain('DynamoDBClient');
    });

    it('should handle 500 status code', () => {
      const result = errorResponse('Error interno del servidor', 500) as APIGatewayProxyStructuredResultV2;
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body!);
      expect(body).toEqual({ success: false, error: 'Error interno del servidor' });
    });
  });
});

import * as fc from 'fast-check';

// Feature: order-management, Property 8: Response format invariant
describe('property tests', () => {
  /**
   * **Validates: Requirements 6.1, 6.2, 6.3**
   *
   * For any random data payload (objects, arrays, strings, numbers, null),
   * successResponse(data) produces a response where JSON.parse(body) equals
   * { success: true, data: <the payload> }, statusCode is 200, and headers
   * include Content-Type application/json.
   */
  it('successResponse always produces { success: true, data } with correct headers and status', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.jsonValue(),
          fc.constant(null),
          fc.string(),
          fc.integer(),
          fc.double({ noNaN: true, noDefaultInfinity: true }),
          fc.array(fc.jsonValue()),
          fc.dictionary(fc.string(), fc.jsonValue())
        ),
        (data) => {
          const result = successResponse(data) as APIGatewayProxyStructuredResultV2;

          // Status code is 200
          expect(result.statusCode).toBe(200);

          // Headers include Content-Type application/json
          expect(result.headers).toBeDefined();
          expect(result.headers!['Content-Type']).toBe('application/json');

          // Body parses to { success: true, data: <the payload> }
          const body = JSON.parse(result.body!);
          expect(body.success).toBe(true);
          expect(body.data).toEqual(data);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Validates: Requirements 6.1, 6.2, 6.3**
   *
   * For any random error message string, errorResponse(message, statusCode)
   * produces a response where JSON.parse(body).success === false,
   * JSON.parse(body).error is at most 255 characters, and Content-Type is
   * application/json.
   */
  it('errorResponse always produces { success: false, error } with error at most 255 chars', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 1000 }),
        fc.integer({ min: 400, max: 599 }),
        (message, statusCode) => {
          const result = errorResponse(message, statusCode) as APIGatewayProxyStructuredResultV2;

          // Status code matches
          expect(result.statusCode).toBe(statusCode);

          // Headers include Content-Type application/json
          expect(result.headers).toBeDefined();
          expect(result.headers!['Content-Type']).toBe('application/json');

          // Body parses correctly
          const body = JSON.parse(result.body!);
          expect(body.success).toBe(false);

          // Error message is at most 255 characters
          expect(typeof body.error).toBe('string');
          expect(body.error.length).toBeLessThanOrEqual(255);
        }
      ),
      { numRuns: 100 }
    );
  });
});
