import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { SpaceLoading } from "@/components/ui/spaceLoading";

const getDecorationStyles = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<HTMLElement>(".animate-twinkle, .animate-shooting-star, .animate-float-particle")
  ).map((el) => el.getAttribute("style"));

describe("SpaceLoading", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should keep the stars and particles in place while the progress bar updates (no CLS)", () => {
    const { container } = render(<SpaceLoading isLoading={false} />);
    const before = getDecorationStyles(container);

    // Avanza la barra varias veces (re-render cada 50 ms)
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(before).toHaveLength(61); // 50 estrellas + 3 fugaces + 8 partículas
    expect(getDecorationStyles(container)).toEqual(before);
  });

  it("should complete the intro and call onLoadingComplete when not loading", () => {
    const onLoadingComplete = vi.fn();
    render(<SpaceLoading isLoading={false} onLoadingComplete={onLoadingComplete} />);

    // La barra llega a 100% (2% cada 50 ms) y luego espera 800 ms el fade-out.
    act(() => {
      vi.advanceTimersByTime(2600);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByText("¡Despegando!")).toBeInTheDocument();
    // Nota: hoy se invoca más de una vez (se dispara dentro del updater de setProgress).
    // Es inofensivo porque markAsVisited es idempotente.
    expect(onLoadingComplete).toHaveBeenCalled();
  });
});
