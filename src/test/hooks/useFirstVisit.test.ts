import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useFirstVisit } from '@/hooks/useFirstVisit';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

// Muestra el valor del hook como texto para poder leerlo desde el HTML.
const Probe = () => createElement('span', null, String(useFirstVisit().isFirstVisit));

describe('useFirstVisit', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should mark the first visit as pending when no localStorage flag exists', () => {
    const { result } = renderHook(() => useFirstVisit());

    expect(result.current.isFirstVisit).toBe(true);
  });

  it('should return null on the server render', () => {
    expect(renderToString(createElement(Probe))).toBe('<span>null</span>');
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

  it('should update every component using the hook after markAsVisited', () => {
    const first = renderHook(() => useFirstVisit());
    const second = renderHook(() => useFirstVisit());

    act(() => {
      first.result.current.markAsVisited();
    });

    expect(second.result.current.isFirstVisit).toBe(false);
  });

  describe('when localStorage is blocked (private mode, disabled cookies)', () => {
    beforeEach(() => {
      vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
        throw new Error('SecurityError');
      });
    });

    it('should not show the intro', () => {
      const { result } = renderHook(() => useFirstVisit());

      expect(result.current.isFirstVisit).toBe(false);
    });

    it('should not throw when marking the visit', () => {
      const { result } = renderHook(() => useFirstVisit());

      expect(() => act(() => result.current.markAsVisited())).not.toThrow();
    });
  });
});
