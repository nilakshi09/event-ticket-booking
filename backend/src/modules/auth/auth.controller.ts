import type { Request, Response } from 'express';
import type { AuthService } from './auth.service';

/** Translates HTTP requests into AuthService calls and shapes the responses. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const { name, email, password } = req.body;
    const result = await this.authService.register({ name, email, password });
    res.status(201).json(result);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;
    const result = await this.authService.login({ email, password });
    res.status(200).json(result);
  };
}
