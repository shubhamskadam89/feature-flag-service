import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../../services/featureService', () => ({
  getFeatures: vi.fn(async () => ({
    data: [{ id: 'f1', key: 'checkout-v2', name: 'Checkout v2', description: '', type: 'BOOLEAN' }],
  })),
  getFeatureStates: vi.fn(async () => ({ data: [{ featureId: 'f1', enabled: false }] })),
  toggleFeatureState: vi.fn(),
  createFeature: vi.fn(),
  updateFeature: vi.fn(),
  deleteFeature: vi.fn(),
}));
vi.mock('../../services/projectService', () => ({
  getProjectByIdWithinOrganization: vi.fn(async () => ({ data: { id: 'p1', name: 'Shop' } })),
}));
vi.mock('../../services/organizationService', () => ({
  getOrganizations: vi.fn(async () => ({ data: [{ id: 'o1', role: 'ADMIN' }] })),
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { toggleFeatureState } from '../../services/featureService';
import { FeatureFlagListPage } from './FeatureFlagListPage';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/projects/p1/flags']}>
      <Routes>
        <Route path="/projects/:projectId/flags" element={<FeatureFlagListPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.setItem('activeOrgId', 'o1');
  localStorage.setItem('activeEnvironmentId', 'e1');
  localStorage.setItem('activeEnvironmentName', 'production');
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.mocked(toggleFeatureState).mockReset();
});

describe('FeatureFlagListPage toggle', () => {
  it('flips immediately, before the server answers', async () => {
    let resolve!: () => void;
    vi.mocked(toggleFeatureState).mockImplementation(() => new Promise((r) => (resolve = () => r({} as never))));
    renderPage();
    const toggle = await screen.findByRole('switch', { name: 'Checkout v2 in production' });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(toggleFeatureState).toHaveBeenCalledWith('e1', 'checkout-v2', true);
    resolve();
    await waitFor(() => expect((toggle as HTMLButtonElement).disabled).toBe(false));
    expect(toggle.getAttribute('aria-checked')).toBe('true');
  });

  it('rolls back when the server refuses', async () => {
    vi.mocked(toggleFeatureState).mockRejectedValue(new Error('Forbidden'));
    renderPage();
    const toggle = await screen.findByRole('switch', { name: 'Checkout v2 in production' });
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle.getAttribute('aria-checked')).toBe('false'));
  });
});
