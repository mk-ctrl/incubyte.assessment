import type { Request, Response } from 'express';
import type { LoginBody, RegisterBody } from './auth.schemas';
import type { AuthService } from './auth.service';

/** Translates HTTP requests into AuthService calls. No business rules here. */
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Body is already validated by validateBody(registerSchema). */
  register = async (req: Request<unknown, unknown, RegisterBody>, res: Response): Promise<void> => {
    const result = await this.auth.register(req.body);
    res.status(201).json(result);
  };

  /** Body is already validated by validateBody(loginSchema). */
  login = async (req: Request<unknown, unknown, LoginBody>, res: Response): Promise<void> => {
    const result = await this.auth.login(req.body);
    res.status(200).json(result);
  };
}
