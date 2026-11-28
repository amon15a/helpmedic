import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error('Unhandled Application Error:', err.message);

  if (err instanceof ZodError) {
    // Afficher le premier message spécifique au champ
    const fieldErrors = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    const firstFieldMessage =
      fieldErrors.find((e) => e.message && e.message !== 'Required')?.message ||
      fieldErrors[0]?.message ||
      'Données de requête invalides.';

    console.error('[ZodError] Champs invalides:', JSON.stringify(fieldErrors));

    return res.status(400).json({
      success: false,
      error: firstFieldMessage,
      details: fieldErrors,
    });
  }

  const statusCode = (err as any).statusCode || 500;
  const message =
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'Une erreur interne est survenue sur le serveur médical sécurisé.'
      : err.message || 'Erreur interne';

  return res.status(statusCode).json({
    success: false,
    error: message,
  });
}
