import { describe, expect, it } from 'vitest';
import { endpoints } from '@/services/endpoints';
import { tokenStore } from '@/services/api';
import type { Tokens } from '@/types/api';

describe('API client contract', () => {
  it('stores and clears tokens in localStorage only', () => {
    const tokens: Tokens = {
      access_token: 'access', refresh_token: 'refresh', token_type: 'bearer', expires_in: 900,
      user: { id: 'u1', email: 'demo@example.org', full_name: 'Demo Learner', phone: '', locale: 'en', status: 'active', is_demo: true, roles: ['student'], created_at: null },
    };
    tokenStore.save(tokens);
    expect(tokenStore.getAccess()).toBe('access');
    expect(tokenStore.getUser()?.roles).toEqual(['student']);
    tokenStore.clear();
    expect(tokenStore.getRefresh()).toBeNull();
  });
  it('exposes all critical workflow endpoint functions', () => {
    for (const name of ['login', 'skillTwin', 'setTargetRole', 'startAttempt', 'evaluate', 'simulate', 'ask', 'publishPortfolio', 'createOfflinePack', 'adminAnalytics'] as const) {
      expect(typeof endpoints[name]).toBe('function');
    }
  });
});
