import type { Request, Response } from 'express';
import { getValidatedBody } from '../../middleware/validate';
import type { LoginInput, RegisterInput } from './auth.schemas';
import type { AuthService } from './auth.service';

/** Translates HTTP requests into AuthService calls and shapes the responses. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    // Pick fields explicitly as well as validating: a second guard against e.g. "role"
    const { name, email, password } = getValidatedBody<RegisterInput>(req);
    const result = await this.authService.register({ name, email, password });
    res.status(201).json(result);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = getValidatedBody<LoginInput>(req);
    const result = await this.authService.login({ email, password });
    res.status(200).json(result);
  };
}
