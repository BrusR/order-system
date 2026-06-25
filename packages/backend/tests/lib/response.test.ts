import { successResponse, errorResponse } from '../../src/lib/response';

describe('response utility', () => {
  describe('successResponse', () => {
    it('returns correct statusCode and headers', () => {
      const result = successResponse(200, { id: '123' });

      expect(result.statusCode).toBe(200);
      expect(result.headers).toEqual({ 'Content-Type': 'application/json' });
    });

    it('returns body with success true and data', () => {
      const data = { id: '123', name: 'Test' };
      const result = successResponse(201, data);
      const body = JSON.parse(result.body);

      expect(body).toEqual({ success: true, data });
    });

    it('works with null data', () => {
      const result = successResponse(200, null);
      const body = JSON.parse(result.body);

      expect(body).toEqual({ success: true, data: null });
    });

    it('works with array data', () => {
      const data = [{ id: '1' }, { id: '2' }];
      const result = successResponse(200, data);
      const body = JSON.parse(result.body);

      expect(body).toEqual({ success: true, data });
    });
  });

  describe('errorResponse', () => {
    it('returns correct statusCode and headers', () => {
      const result = errorResponse(400, 'Bad request');

      expect(result.statusCode).toBe(400);
      expect(result.headers).toEqual({ 'Content-Type': 'application/json' });
    });

    it('returns body with success false and error message', () => {
      const result = errorResponse(404, 'Not found');
      const body = JSON.parse(result.body);

      expect(body).toEqual({ success: false, error: 'Not found' });
    });

    it('truncates error messages longer than 500 characters', () => {
      const longMessage = 'x'.repeat(600);
      const result = errorResponse(500, longMessage);
      const body = JSON.parse(result.body);

      expect(body.error.length).toBe(500);
      expect(body.error).toBe('x'.repeat(500));
    });

    it('does not truncate messages at exactly 500 characters', () => {
      const exactMessage = 'a'.repeat(500);
      const result = errorResponse(400, exactMessage);
      const body = JSON.parse(result.body);

      expect(body.error.length).toBe(500);
      expect(body.error).toBe(exactMessage);
    });

    it('handles empty error message', () => {
      const result = errorResponse(500, '');
      const body = JSON.parse(result.body);

      expect(body).toEqual({ success: false, error: '' });
    });
  });
});
