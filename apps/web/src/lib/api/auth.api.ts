import type { AuthUserDto } from '@my-water-rule/shared';

import { apiRequest } from './client';

export interface SignupPayload {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface PlumberLoginPayload {
  phoneNumber: string;
  secretPin: string;
}

interface AuthUserResponse {
  user: AuthUserDto;
}

export async function signupCustomer(payload: SignupPayload): Promise<AuthUserDto> {
  const data = await apiRequest<AuthUserResponse>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function loginUser(payload: LoginPayload): Promise<AuthUserDto> {
  const data = await apiRequest<AuthUserResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function loginPlumberWithPin(payload: PlumberLoginPayload): Promise<AuthUserDto> {
  const data = await apiRequest<AuthUserResponse>('/auth/plumber-login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function logoutUser(): Promise<void> {
  await apiRequest<null>('/auth/logout', {
    method: 'POST',
  });
}

export async function fetchCurrentUser(): Promise<AuthUserDto> {
  const data = await apiRequest<AuthUserResponse>('/auth/me', {
    method: 'GET',
    cache: 'no-store',
  });
  return data.user;
}
