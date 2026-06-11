// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';
import * as api from '../lib/api';

// Keep the real api module except for /auth/me, which the AuthProvider calls on
// mount to validate a stored token. We stub it so tests never hit the network.
vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, me: vi.fn() };
});

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <div>Secret Dashboard</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe('ProtectedRoute', () => {
  it('redirects to /login when there is no token', async () => {
    renderAt('/');

    expect(await screen.findByText('Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Secret Dashboard')).not.toBeInTheDocument();
    expect(api.me).not.toHaveBeenCalled();
  });

  it('renders the protected content when a valid token is present', async () => {
    localStorage.setItem('uservault_token', 'fake-token');
    api.me.mockResolvedValue({ id: 'u1', email: 'user@example.com' });

    renderAt('/');

    expect(await screen.findByText('Secret Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Login Screen')).not.toBeInTheDocument();
  });
});
