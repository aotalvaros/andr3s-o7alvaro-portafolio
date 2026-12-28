import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Modal from "@/components/ui/Modal";

describe("Modal", () => {
  afterEach(() => {
    document.body.style.overflow = "";
  });

  it("renders nothing and leaves the page scroll alone when closed", () => {
    render(<Modal open={false} onClose={vi.fn()}>Content</Modal>);

    expect(screen.queryByText("Content")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("locks the page scroll while open and restores the previous value on close", () => {
    document.body.style.overflow = "scroll";
    const { rerender } = render(<Modal open onClose={vi.fn()}>Content</Modal>);

    expect(document.body.style.overflow).toBe("hidden");

    rerender(<Modal open={false} onClose={vi.fn()}>Content</Modal>);

    expect(document.body.style.overflow).toBe("scroll");
  });

  it("restores the page scroll when unmounted while open", () => {
    const { unmount } = render(<Modal open onClose={vi.fn()}>Content</Modal>);

    unmount();

    expect(document.body.style.overflow).toBe("");
  });

  it("keeps the scroll inside the content when it reaches the end", () => {
    render(<Modal open onClose={vi.fn()}>Content</Modal>);

    expect(screen.getByText("Content")).toHaveClass("overflow-y-auto", "overscroll-contain");
  });

  it("does not add a scroll area when isCrollable is false", () => {
    render(<Modal open onClose={vi.fn()} isCrollable={false}>Content</Modal>);

    expect(screen.getByText("Content")).not.toHaveClass("overflow-y-auto");
  });

  it("closes with Escape, the close button and the backdrop, but not on the content", () => {
    const onClose = vi.fn();
    const { container } = render(<Modal open onClose={onClose}>Content</Modal>);

    fireEvent.click(screen.getByText("Content"));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByLabelText("Cerrar modal"));
    fireEvent.click(container.firstChild as HTMLElement);

    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
