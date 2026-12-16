import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny, z } from 'zod';
import { AppError } from '../lib/errors.js';

type Source = 'body' | 'query' | 'params';

/** Validates and replaces req[source] with the parsed (typed, normalised) value. */
export const validate =
  <S extends ZodTypeAny>(schema: S, source: Source = 'body') =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      const first = Object.values(fieldErrors).flat()[0] ?? result.error.issues[0]?.message ?? 'Invalid request.';
      return next(new AppError(422, 'VALIDATION_ERROR', first, { fieldErrors }));
    }
    (req as unknown as Record<Source, z.infer<S>>)[source] = result.data;
    next();
  };
