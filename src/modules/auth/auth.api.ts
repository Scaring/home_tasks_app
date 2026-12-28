/**
 * Auth & Registration frontend API client.
 */

import { request } from '../../shared/api/httpClient';
import type {
  AgeMode,
  AuthMeResponse,
  CreateInviteResponse,
  RegisterResponse,
} from '../../../shared/types';

export const authApi = {
  register: (payload: {
    familyName: string;
    parentName: string;
    parentEmail: string;
    parentPassword: string;
    parentPhone: string;
    parentAvatar?: string;
    parentPin?: string;
    children: Array<{
      name: string;
      phone: string;
      avatar?: string;
      ageMode?: AgeMode;
      pin?: string;
    }>;
  }) =>
    request<RegisterResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyEmail: (token: string) =>
    request<AuthMeResponse>('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  loginParent: (email: string, password: string) =>
    request<AuthMeResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  loginChild: (phoneNumber: string, pin: string) =>
    request<AuthMeResponse & { pinInitialized?: boolean }>('/api/auth/child-login', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber, pin }),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getMe: () => request<AuthMeResponse>('/api/auth/me'),

  createInvite: (
    familyId: string,
    payload?: { parentName?: string; phoneNumber?: string }
  ) =>
    request<CreateInviteResponse>(`/api/families/${familyId}/invites`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    }),

  acceptInvite: (payload: {
    code: string;
    name: string;
    email: string;
    password: string;
    phoneNumber: string;
    avatar?: string;
  }) =>
    request<AuthMeResponse>('/api/auth/invites/accept', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  setChildPin: (familyId: string, memberId: string, pin: string) =>
    request<{ updated: true }>(`/api/families/${familyId}/members/${memberId}/pin`, {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),

  verifyParentPin: (familyId: string, pin: string) =>
    request<{ valid: boolean }>(`/api/families/${familyId}/parent-pin/verify`, {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),
};
