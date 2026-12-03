import type { AuthSession, LoginInput, RegisterInput } from '../types/auth';
import { apiClient } from './client';

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false;
  const session = value as Partial<AuthSession>;
  return (
    typeof session.accessToken === 'string' &&
    typeof session.tokenType === 'string' &&
    typeof session.expiresAtUtc === 'string' &&
    typeof session.userId === 'string' &&
    typeof session.email === 'string' &&
    typeof session.fullName === 'string' &&
    Array.isArray(session.roles) &&
    session.roles.every((role) => typeof role === 'string')
  );
}

async function authenticate(path: string, input: LoginInput | RegisterInput): Promise<AuthSession> {
  const { data } = await apiClient.post<unknown>(path, input);
  if (!isAuthSession(data)) {
    throw new Error('The authentication response did not match the expected shape.');
  }
  return data;
}

export function login(input: LoginInput): Promise<AuthSession> {
  return authenticate('/api/auth/login', input);
}

export function register(input: RegisterInput): Promise<AuthSession> {
  return authenticate('/api/auth/register', input);
}
