import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { useFirstVisit } from '@/hooks/useFirstVisit';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

describe('useFirstVisit', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should mark the first visit as pending when no localStorage flag exists', () => {
    const { result } = renderHook(() => useFirstVisit());

    expect(result.current.isFirstVisit).toBe(true);
  });

  it('should return null before mounting (server render)', () => {
    let serverValue: boolean | null | undefined;
    const Probe = () => {
      serverValue = useFirstVisit().isFirstVisit;
      return null;
    };

    renderToString(createElement(Probe));

    expect(serverValue).toBeNull();
  });

  it('should detect a repeated visit when the flag already exists', () => {
    localStorage.setItem('has-visited', 'true');

    const { result } = renderHook(() => useFirstVisit());

    expect(result.current.isFirstVisit).toBe(false);
  });

  it('should persist the visited state after calling markAsVisited', () => {
    const { result } = renderHook(() => useFirstVisit());

    act(() => {
      result.current.markAsVisited();
    });

    expect(result.current.isFirstVisit).toBe(false);
    expect(localStorage.getItem('has-visited')).toBe('true');
  });
});
