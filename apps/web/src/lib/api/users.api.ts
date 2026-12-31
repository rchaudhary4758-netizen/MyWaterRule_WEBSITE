import type { AuthUserDto } from '@my-water-rule/shared';

import { apiRequest } from './client';

export interface UpdateMyProfilePayload {
  fullName?: string;
  phoneNumber?: string;
  avatarUrl?: string;
  businessName?: string;
  bio?: string;
}

export async function fetchMyProfile(): Promise<AuthUserDto> {
  return apiRequest<AuthUserDto>('/users/me', {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function updateMyProfile(payload: UpdateMyProfilePayload): Promise<AuthUserDto> {
  return apiRequest<AuthUserDto>('/users/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
