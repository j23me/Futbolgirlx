import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../state/AppContext';
import { AuthProvider } from '../state/AuthContext';
import { SplashScreen } from './SplashScreen';

vi.mock('../config', async (importOriginal) => ({
  ...await importOriginal<typeof import('../config')>(),
  USE_SUPABASE: false,
  PERSIST_STATE: false,
}));

afterEach(cleanup);

describe('SplashScreen', () => {
  it('shows Learn More with a blue background and readable text at rest', () => {
    localStorage.clear();
    render(
      <AuthProvider>
        <AppProvider>
          <SplashScreen />
        </AppProvider>
      </AuthProvider>,
    );

    const learnMore = screen.getByRole('button', { name: 'Learn More' });
    expect(learnMore.className).toContain('bg-primary-500');
    expect(learnMore.className).toContain('text-white');
    expect(learnMore.className).not.toContain('bg-white');
  });
});
