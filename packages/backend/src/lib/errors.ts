export class ValidationError extends Error {
  readonly name = 'ValidationError';

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

export class NotFoundError extends Error {
  readonly name = 'NotFoundError';

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

export class StateTransitionError extends Error {
  readonly name = 'StateTransitionError';

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, StateTransitionError.prototype);
  }
}

export class ServiceUnavailableError extends Error {
  readonly name = 'ServiceUnavailableError';

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, ServiceUnavailableError.prototype);
  }
}
