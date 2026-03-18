export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(`${resource} with id '${id}' not found`, 404, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class BadRequestError extends AppError {
  constructor(message: string) {
    super(message, 400, 'BAD_REQUEST');
    this.name = 'BadRequestError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT');
    this.name = 'ConflictError';
  }
}

export class TagNotFoundError extends AppError {
  constructor(epc: string) {
    super(`No tag found with EPC '${epc}'`, 404, 'TAG_NOT_FOUND');
    this.name = 'TagNotFoundError';
  }
}

export class ReaderNotFoundError extends AppError {
  constructor(readerId: string) {
    super(`Reader '${readerId}' not found`, 404, 'READER_NOT_FOUND');
    this.name = 'ReaderNotFoundError';
  }
}
