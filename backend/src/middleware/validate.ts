import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { ValidationError } from '../errors/app-error';

/**
 * Validates req.body against a Zod schema and replaces it with the parsed value
 * (trimmed, coerced, unknown keys stripped). Invalid input never reaches a controller.
 */
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || '(body)',
        message: issue.message,
      }));
      const message = details.map((d) => `${d.field}: ${d.message}`).join('; ');
      throw new ValidationError(message, details);
    }
    req.body = result.data;
    next();
  };
}
