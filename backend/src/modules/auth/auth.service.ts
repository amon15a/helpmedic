import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { db } from '../../db/database';
import { User, UserRole } from '../../types';
import { ENV } from '../../config/env';

export class AuthService {
  async register(data: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    role: UserRole;
    phone?: string;
  }): Promise<{ user: Omit<User, 'password_hash' | 'two_factor_secret'>; token: string }> {
    // Vérification unicité email
    const existing = Array.from(db.users.values()).find(
      (u) => u.email.toLowerCase() === data.email.toLowerCase()
    );
    if (existing) {
      throw new Error('Un compte existe déjà avec cette adresse email.');
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(data.password, salt);
    const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

    const newUser: User = {
      id: userId,
      email: data.email.toLowerCase().trim(),
      password_hash,
      role: data.role,
      first_name: data.first_name,
      last_name: data.last_name,
      phone: data.phone,
      two_factor_enabled: false,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    db.users.set(userId, newUser);

    const token = this.generateToken(newUser, false);
    const { password_hash: _, two_factor_secret: __, ...userProfile } = newUser;
    return { user: userProfile, token };
  }

  async login(
    email: string,
    password: string
  ): Promise<{
    user: Omit<User, 'password_hash' | 'two_factor_secret'>;
    token: string;
    requires2FA: boolean;
  }> {
    const user = Array.from(db.users.values()).find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim()
    );

    if (!user || !user.is_active) {
      throw new Error('Identifiants de connexion invalides.');
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new Error('Identifiants de connexion invalides.');
    }

    const requires2FA = user.two_factor_enabled;
    const token = this.generateToken(user, !requires2FA);
    const { password_hash: _, two_factor_secret: __, ...userProfile } = user;

    return { user: userProfile, token, requires2FA };
  }

  async generate2FASetup(userId: string): Promise<{ secret: string; qrCodeDataUrl: string }> {
    const user = db.users.get(userId);
    if (!user) throw new Error('Utilisateur non trouvé');

    const secret = authenticator.generateSecret();
    const otpAuthUrl = authenticator.keyuri(
      user.email,
      'Plateforme Medicale Proximite',
      secret
    );

    const qrCodeDataUrl = await QRCode.toDataURL(otpAuthUrl);

    // Sauvegarde temporaire du secret
    user.two_factor_secret = secret;
    db.users.set(user.id, user);

    return { secret, qrCodeDataUrl };
  }

  async verifyAndEnable2FA(
    userId: string,
    token: string
  ): Promise<{ token: string; message: string }> {
    const user = db.users.get(userId);
    if (!user || !user.two_factor_secret) {
      throw new Error('Configuration 2FA non initiée pour ce compte.');
    }

    const isValid = authenticator.verify({
      token: token.trim(),
      secret: user.two_factor_secret,
    });

    if (!isValid) {
      throw new Error('Code 2FA invalide ou expiré.');
    }

    user.two_factor_enabled = true;
    db.users.set(user.id, user);

    // Émettre un token avec 2FA validé
    const validatedToken = this.generateToken(user, true);
    return {
      token: validatedToken,
      message: 'Authentification à deux facteurs validée et activée avec succès.',
    };
  }

  private generateToken(user: User, two_factor_verified: boolean): string {
    return jwt.sign(
      {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone,
        role: user.role,
        two_factor_enabled: user.two_factor_enabled,
        two_factor_verified,
      },
      ENV.JWT_SECRET,
      { expiresIn: '24h' }
    );
  }
}

export const authService = new AuthService();
