import type { User } from '../../db/types.js';

export type NextStep = 'profile' | 'website' | 'dashboard';

export function nextStep(user: User): NextStep {
  if (!user.onboarding.profileCompleted) return 'profile';
  if (!user.onboarding.websiteCompleted) return 'website';
  return 'dashboard';
}

export function toUserDto(user: User) {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    avatarUrl: user.avatarUrl,
    website: user.website,
    onboarding: user.onboarding,
    timezone: user.timezone,
    nextStep: nextStep(user),
  };
}
