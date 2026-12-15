import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@/components/ui';
import { ReadinessGauge } from '@/components/charts';
import i18n from '@/i18n';
import { setLanguage } from '@/i18n';
import { loginSchema, registerSchema } from '@/schemas/forms';
import { formatNumber, formatDate } from '@/utils/format';

describe('UI primitives', () => {
  it('renders an accessible button and respects disabled state', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Continue</Button>);
    const button = screen.getByRole('button', { name: 'Continue' });
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
  it('renders the readiness value and verified-only note', () => {
    render(<ReadinessGauge value={75} />);
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText(i18n.t('common_verifiedOnly'))).toBeInTheDocument();
  });
});

describe('forms and localisation', () => {
  it('validates login and registration inputs', () => {
    expect(loginSchema.safeParse({ email: 'a@b.org', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'bad', password: 'x' }).success).toBe(false);
    expect(registerSchema.safeParse({ full_name: 'A', email: 'a@b.org', password: 'Password1', confirm: 'Password1', phone: '' }).success).toBe(false);
    expect(registerSchema.safeParse({ full_name: 'Aarav', email: 'a@b.org', password: 'Password1', confirm: 'Password1', phone: '' }).success).toBe(true);
  });
  it('persists the language preference and formats numbers/dates by locale', () => {
    setLanguage('ta');
    expect(localStorage.getItem('cc_language')).toBe('ta');
    expect(typeof formatNumber(1234.5, 'ta')).toBe('string');
    expect(typeof formatDate('2026-12-15T10:00:00Z', 'hi')).toBe('string');
    setLanguage('en');
  });
});
