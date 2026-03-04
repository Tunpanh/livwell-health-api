import AppError from '../../src/utils/AppError.js';

describe('AppError', () => {
  it('sets message and statusCode', () => {
    const err = new AppError('Not found', 404);
    expect(err.message).toBe('Not found');
    expect(err.statusCode).toBe(404);
    expect(err.name).toBe('AppError');
  });

  it('defaults statusCode to 500 and code to INTERNAL_ERROR', () => {
    const err = new AppError('Oops');
    expect(err.statusCode).toBe(500);
    expect(err.code).toBe('INTERNAL_ERROR');
  });

  it('stores custom code and details', () => {
    const err = new AppError('Validation failed', 422, 'VALIDATION_ERROR', [
      { field: 'email', message: 'Invalid' },
    ]);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.details).toHaveLength(1);
    expect(err.details[0].field).toBe('email');
  });

  it('is instanceof Error', () => {
    const err = new AppError('Test');
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });
});
