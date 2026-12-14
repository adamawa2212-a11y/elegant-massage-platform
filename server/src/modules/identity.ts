import { Body, Controller, Get, Module, Post, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { all, insert, one, run } from '../common/db';
import { config } from '../common/config';
import { conflict, notFound, unauthorized } from '../common/errors';
import {
  generateOtp, hashOtp, hashPassword, JwtAuthGuard, newId, safeEqualHex, signJwt, verifyPassword,
  type JwtPayload,
} from '../common/auth';
import { parse } from '../common/validate';

const phoneSchema = z.string().regex(/^\+?\d{8,15}$/);
const otpRequestSchema = z.object({ phone: phoneSchema }).strict();
const otpVerifySchema = z.object({ phone: phoneSchema, code: z.string().length(6), requestId: z.string() }).strict();
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(8) }).strict();

@Controller('auth')
export class IdentityController {
  @Post('otp/request')
  requestOtp(@Body() body: unknown) {
    const { phone } = parse(otpRequestSchema, body);
    const since = Date.now() - 3_600_000;
    const recent = all<{ count: number }>('SELECT COUNT(*) AS count FROM otp_challenges WHERE phone = ? AND created_at > ?', [phone, since])[0];
    if (Number(recent?.count ?? 0) >= 3) throw conflict('OTP_RATE_LIMIT', 'Too many codes requested. Try again later.');

    const code = generateOtp();
    const requestId = newId('otp');
    insert('otp_challenges', {
      id: requestId, phone, code_hash: hashOtp(code, phone), expires_at: Date.now() + 300_000,
      attempts: 0, consumed_at: null, created_at: Date.now(),
    });
    // In local development the code is returned so the flow can be tested without an SMS provider.
    return { requestId, expiresInSeconds: 300, ...(config.isProd ? {} : { devCode: code }) };
  }

  @Post('otp/verify')
  verifyOtp(@Body() body: unknown) {
    const { phone, code, requestId } = parse(otpVerifySchema, body);
    const challenge = one<{ id: string; phone: string; code_hash: string; expires_at: number; attempts: number; consumed_at: number | null }>(
      'SELECT * FROM otp_challenges WHERE id = ?', [requestId],
    );
    if (!challenge || challenge.phone !== phone) throw unauthorized('INVALID_CHALLENGE', 'Invalid OTP request');
    if (challenge.consumed_at !== null) throw unauthorized('OTP_CONSUMED', 'Code already used');
    if (challenge.expires_at < Date.now()) throw unauthorized('OTP_EXPIRED', 'Code expired');
    if (challenge.attempts >= 5) throw conflict('OTP_LOCKED', 'Too many attempts. Request a new code.');

    if (!safeEqualHex(hashOtp(code, phone), challenge.code_hash)) {
      run('UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = ?', [requestId]);
      throw unauthorized('INVALID_OTP', 'Incorrect code');
    }
    run('UPDATE otp_challenges SET consumed_at = ? WHERE id = ?', [Date.now(), requestId]);

    let user = one<{ id: string; name: string; roles: string }>('SELECT id, name, roles FROM users WHERE phone = ?', [phone]);
    if (!user) {
      const id = newId('user');
      insert('users', { id, phone, email: null, name: `Customer ${phone.slice(-4)}`, password_hash: null, roles: JSON.stringify(['CUSTOMER']), status: 'ACTIVE', created_at: new Date().toISOString(), last_login_at: null });
      user = { id, name: `Customer ${phone.slice(-4)}`, roles: JSON.stringify(['CUSTOMER']) };
    }
    run('UPDATE users SET last_login_at = ? WHERE id = ?', [new Date().toISOString(), user.id]);
    const roles = JSON.parse(user.roles) as string[];
    return { accessToken: signJwt({ sub: user.id, roles, name: user.name }, 3600), user: { id: user.id, name: user.name, roles } };
  }

  @Post('staff/login')
  login(@Body() body: unknown) {
    const { email, password } = parse(loginSchema, body);
    const user = one<{ id: string; name: string; roles: string; password_hash: string | null; status: string }>(
      'SELECT id, name, roles, password_hash, status FROM users WHERE email = ?', [email],
    );
    if (!user || user.status !== 'ACTIVE' || !user.password_hash || !verifyPassword(password, user.password_hash)) {
      throw unauthorized('INVALID_CREDENTIALS', 'Invalid email or password');
    }
    const roles = JSON.parse(user.roles) as string[];
    if (!roles.some((role) => ['ADMIN', 'OPERATOR', 'THERAPIST'].includes(role))) throw unauthorized('NOT_STAFF', 'Not a staff account');
    run('UPDATE users SET last_login_at = ? WHERE id = ?', [new Date().toISOString(), user.id]);
    return { accessToken: signJwt({ sub: user.id, roles, name: user.name }, 900), user: { id: user.id, name: user.name, roles } };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() request: { user: JwtPayload }) {
    const user = one<{ id: string; name: string; phone: string | null; email: string | null; roles: string }>(
      'SELECT id, name, phone, email, roles FROM users WHERE id = ?', [request.user.sub],
    );
    if (!user) throw notFound('USER_NOT_FOUND');
    return { id: user.id, name: user.name, phone: user.phone, email: user.email, roles: JSON.parse(user.roles) };
  }
}

@Module({ controllers: [IdentityController], providers: [JwtAuthGuard] })
export class IdentityModule {}
