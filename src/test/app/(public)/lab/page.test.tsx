import LabPage from '@/app/(public)/lab/page';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { redirect } from 'next/navigation';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
}));

describe('LabPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should redirect to home from the server', () => {
    LabPage();

    expect(redirect).toHaveBeenCalledTimes(1);
    expect(redirect).toHaveBeenCalledWith('/');
  });
});
