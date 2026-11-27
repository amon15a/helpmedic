import { authService } from '../src/modules/auth/auth.service';
import { requireRole } from '../src/middleware/rbac';
import { require2FA } from '../src/middleware/twoFactor';
import { db } from '../src/db/database';
import { AuthenticatedUser } from '../src/middleware/auth';
import { authenticator } from 'otplib';

describe('Sécurité - Authentification, 2FA & Contrôle d\'Accès RBAC', () => {
  const uniqueEmail = `test.patient.${Date.now()}@medproximite.fr`;

  it('permet l\'inscription sécurisée d\'un patient avec mot de passe fort et hachage bcrypt', async () => {
    const result = await authService.register({
      email: uniqueEmail,
      password: 'PasswordSecure123!',
      first_name: 'Camille',
      last_name: 'Leroy',
      role: 'patient',
      phone: '0612345678',
    });

    expect(result.user.email).toBe(uniqueEmail);
    expect(result.token).toBeDefined();

    // Vérifier que le mot de passe est bien haché dans la base et non en clair
    const storedUser = Array.from(db.users.values()).find((u) => u.email === uniqueEmail);
    expect(storedUser).toBeDefined();
    expect(storedUser?.password_hash).not.toBe('PasswordSecure123!');
    expect(storedUser?.password_hash).toMatch(/^\$2[aby]\$\d+\$/);
  });

  it('rejette la connexion avec un mot de passe incorrect', async () => {
    await expect(
      authService.login(uniqueEmail, 'MauvaisMotDePasse123!')
    ).rejects.toThrow('Identifiants de connexion invalides');
  });

  it('permet la connexion avec mot de passe correct', async () => {
    const result = await authService.login(uniqueEmail, 'PasswordSecure123!');
    expect(result.user.email).toBe(uniqueEmail);
    expect(result.token).toBeDefined();
    expect(result.requires2FA).toBe(false);
  });

  it('génère un secret TOTP et un QR Code valide pour la mise en place du 2FA', async () => {
    const doctorUser = Array.from(db.users.values()).find((u) => u.role === 'doctor');
    expect(doctorUser).toBeDefined();

    const setup = await authService.generate2FASetup(doctorUser!.id);
    expect(setup.secret).toBeDefined();
    expect(setup.secret.length).toBeGreaterThanOrEqual(16);
    expect(setup.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);

    // Vérifier la validation d'un code TOTP réel avec otplib
    const validToken = authenticator.generate(setup.secret);
    const verifyResult = await authService.verifyAndEnable2FA(doctorUser!.id, validToken);
    expect(verifyResult.token).toBeDefined();
    expect(verifyResult.message).toContain('activée avec succès');

    // Vérifier qu'un mauvais code est rejeté
    await expect(
      authService.verifyAndEnable2FA(doctorUser!.id, '000000')
    ).rejects.toThrow('Code 2FA invalide ou expiré');
  });

  it('vérifie le contrôle d\'accès basé sur les rôles (RBAC)', () => {
    const rbacDoctorOnly = requireRole('doctor');

    // Cas 1 : Utilisateur avec rôle patient -> 403 Forbidden
    const patientReq = {
      user: { id: 'p-1', email: 'p@test.fr', role: 'patient' } as AuthenticatedUser,
    } as any;

    let forbiddenCalled = false;
    const resForbidden = {
      status: (code: number) => {
        if (code === 403) forbiddenCalled = true;
        return {
          json: (data: any) => data,
        };
      },
    } as any;

    let nextCalled = false;
    rbacDoctorOnly(patientReq, resForbidden, () => {
      nextCalled = true;
    });

    expect(forbiddenCalled).toBe(true);
    expect(nextCalled).toBe(false);

    // Cas 2 : Utilisateur avec rôle doctor -> Next appelé
    const doctorReq = {
      user: { id: 'd-1', email: 'd@test.fr', role: 'doctor' } as AuthenticatedUser,
    } as any;

    let nextDoctorCalled = false;
    rbacDoctorOnly(doctorReq, resForbidden, () => {
      nextDoctorCalled = true;
    });

    expect(nextDoctorCalled).toBe(true);
  });

  it('bloque les opérations professionnelles sensibles si le 2FA n\'est pas vérifié', () => {
    // Médecin sans 2FA vérifié
    const req = {
      user: {
        id: 'doc-1',
        email: 'doc@med.fr',
        role: 'doctor',
        two_factor_enabled: true,
        two_factor_verified: false,
      } as AuthenticatedUser,
    } as any;

    let status403 = false;
    let responseData: any = null;
    const res = {
      status: (code: number) => {
        if (code === 403) status403 = true;
        return {
          json: (data: any) => {
            responseData = data;
            return data;
          },
        };
      },
    } as any;

    let nextCalled = false;
    require2FA(req, res, () => {
      nextCalled = true;
    });

    expect(status403).toBe(true);
    expect(nextCalled).toBe(false);
    expect(responseData.requires2FAVerification).toBe(true);
  });
});
