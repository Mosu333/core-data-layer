import { ConflictException } from '@nestjs/common';

// Turns a MongoDB duplicate key error (11000) into 409 Conflict
export function rethrowDuplicate(error: any): never {
  if (error?.code === 11000) {
    throw new ConflictException('Duplicate value: resource already exists');
  }
  throw error;
}
