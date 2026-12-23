/* eslint-disable @typescript-eslint/no-explicit-any */
import { useLogin } from "@/components/auth/hook/useLogin";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useLoginForm } from "@/components/auth/hook/useLoginForm";
import { renderHook, act } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { useIsMobile } from '@/hooks/useIsMobile';
import { useRecaptcha } from '@/hooks/useRecaptcha';

vi.mock('@/hooks/useIsMobile');
vi.mock("@/components/auth/hook/useLogin");
vi.mock('@/hooks/useRecaptcha');
vi.mock("react-hook-form", async (importActual) => {
  const actual = await importActual<typeof import("react-hook-form")>();
  return {
    ...actual,
    useForm: vi.fn().mockReturnValue({
      control: {},
      handleSubmit: vi.fn(),
      register: vi.fn(),
      formState: { errors: {} },
    }),
  };
});
vi.mock("react-google-recaptcha", () => {
  return {
    __esModule: true,
    default: vi.fn().mockImplementation(() => null),
  };
});

describe("useLoginForm", () => {
  const mockauth = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    (useLogin as any).mockReturnValue({
      auth: mockauth,
    });

    (useForm as any).mockReturnValue({
      register: vi.fn(),
      handleSubmit: vi.fn((fn) => fn),
      formState: {
        errors: {},
        isSubmitting: false,
      },
    });

    vi.mocked(useIsMobile).mockReturnValue(false);

    // Mock useRecaptcha con isVerified=false para que onSubmit no haga early return
    vi.mocked(useRecaptcha).mockReturnValue({
      recaptchaRef: { current: null } as any,
      isVerified: false,
      onChangeReCaptcha: vi.fn(),
    });

  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should initialize with correct default values", () => {
    vi.mocked(useRecaptcha).mockReturnValue({
      recaptchaRef: { current: null } as any,
      isVerified: true,
      onChangeReCaptcha: vi.fn(),
    });
    const { result } = renderHook(() => useLoginForm());

    expect(result.current.showPassword).toBe(false);
    expect(result.current.isButtonDisabled).toBe(true);
    expect(result.current.errors).toEqual({});
    expect(result.current.isSubmitting).toBe(false);
  });

  it("should toggle password visibility", () => {
    const { result } = renderHook(() => useLoginForm());

    expect(result.current.showPassword).toBe(false);

    act(() => {
      result.current.setShowPassword(true);
    });

    expect(result.current.showPassword).toBe(true);
  });

  describe("after submitting", () => {
    const assign = vi.fn();
    const originalLocation = window.location;
    const mockFormData = { email: "test@test.com", password: "password123" };

    beforeEach(() => {
      Object.defineProperty(window, "location", { configurable: true, value: { ...originalLocation, assign } });
    });

    afterEach(() => {
      Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
    });

    it("logs in and does a single full navigation to /admin", async () => {
      mockauth.mockResolvedValue({ message: "ok", mustChangePassword: false });
      const { result } = renderHook(() => useLoginForm());

      await act(async () => {
        await result.current.onSubmit(mockFormData);
      });

      expect(mockauth).toHaveBeenCalledWith(mockFormData);
      expect(assign).toHaveBeenCalledTimes(1);
      expect(assign).toHaveBeenCalledWith("/admin");
    });

    it("handles a wrong password without an unhandled rejection or navigation", async () => {
      mockauth.mockRejectedValue(new Error("Contraseña incorrecta"));
      const { result } = renderHook(() => useLoginForm());

      await expect(
        act(async () => {
          await result.current.onSubmit(mockFormData);
        })
      ).resolves.toBeUndefined();
      expect(assign).not.toHaveBeenCalled();
    });

    it("does not log in while the reCAPTCHA is pending", async () => {
      vi.mocked(useRecaptcha).mockReturnValue({
        recaptchaRef: { current: null } as any,
        isVerified: true,
        onChangeReCaptcha: vi.fn(),
      });
      const { result } = renderHook(() => useLoginForm());

      await act(async () => {
        await result.current.onSubmit(mockFormData);
      });

      expect(mockauth).not.toHaveBeenCalled();
      expect(assign).not.toHaveBeenCalled();
    });
  });

  it("should enable button when reCAPTCHA is completed", () => {
    vi.mocked(useRecaptcha).mockReturnValue({
      recaptchaRef: { current: null } as any,
      isVerified: false,
      onChangeReCaptcha: vi.fn(),
    });

    const { result } = renderHook(() => useLoginForm());

    expect(result.current.isButtonDisabled).toBe(false);
  });

  it("should disable button when reCAPTCHA is not completed", () => {
    vi.mocked(useRecaptcha).mockReturnValue({
      recaptchaRef: { current: null } as any,
      isVerified: true,
      onChangeReCaptcha: vi.fn(),
    });

    const { result } = renderHook(() => useLoginForm());

    expect(result.current.isButtonDisabled).toBe(true);
  });

  it("should handle form validation errors", () => {
    const mockErrors = {
      email: { message: "Email is required" },
      password: { message: "Password is required" },
    };

    (useForm as any).mockReturnValue({
      register: vi.fn(),
      handleSubmit: vi.fn(),
      formState: {
        errors: mockErrors,
        isSubmitting: false,
      },
    });

    const { result } = renderHook(() => useLoginForm());

    expect(result.current.errors).toEqual(mockErrors);
  });

  it("should show submitting state during authentication", () => {
    (useForm as any).mockReturnValue({
      register: vi.fn(),
      handleSubmit: vi.fn(),
      formState: {
        errors: {},
        isSubmitting: true,
      },
    });

    const { result } = renderHook(() => useLoginForm());

    expect(result.current.isSubmitting).toBe(true);
  });

  it("should return all required form methods and state", () => {
    const { result } = renderHook(() => useLoginForm());

    expect(result.current).toHaveProperty("register");
    expect(result.current).toHaveProperty("handleSubmit");
    expect(result.current).toHaveProperty("errors");
    expect(result.current).toHaveProperty("isSubmitting");
    expect(result.current).toHaveProperty("onSubmit");
    expect(result.current).toHaveProperty("showPassword");
    expect(result.current).toHaveProperty("setShowPassword");
    expect(result.current).toHaveProperty("recaptchaRef");
    expect(result.current).toHaveProperty("onChangeReCaptcha");
    expect(result.current).toHaveProperty("isButtonDisabled");
  });

  it("should handle reCAPTCHA ref being null", () => {
    vi.mocked(useRecaptcha).mockReturnValue({
      recaptchaRef: { current: null } as any,
      isVerified: true,
      onChangeReCaptcha: vi.fn(),
    });
    const { result } = renderHook(() => useLoginForm());

    expect(result.current.recaptchaRef.current).toBeNull();
    expect(result.current.isButtonDisabled).toBe(true);
  });

  it('should set captchaSize to "normal" on desktop', () => {
    vi.mocked(useIsMobile).mockReturnValue(false);

    const { result } = renderHook(() => useLoginForm());

    expect(result.current.captchaSize).toBe('normal');
  });
  
   it('should set captchaSize to "compact" on mobile', () => {
      vi.mocked(useIsMobile).mockReturnValue(true);

      const { result } = renderHook(() => useLoginForm());

      expect(result.current.captchaSize).toBe('compact');
    });

});
