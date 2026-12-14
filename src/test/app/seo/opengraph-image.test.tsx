import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ImageResponse } from "next/og";
import OpengraphImage, { alt, size, contentType } from "@/app/opengraph-image";

// ImageResponse necesita el runtime de Next; aquí solo se verifica qué recibe.
vi.mock("next/og", () => ({
  ImageResponse: vi.fn(),
}));

describe("opengraph-image", () => {
  it("should export the standard OG image config", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(alt).toContain("Andrés Otalvaro");
  });

  it("should render the name, role and main technologies", () => {
    OpengraphImage();

    const [element, options] = vi.mocked(ImageResponse).mock.calls[0];
    expect(options).toEqual(size);

    render(element);
    expect(screen.getByText("Andrés Otalvaro")).toBeInTheDocument();
    expect(screen.getByText("Ingeniero de Software | Desarrollador Frontend")).toBeInTheDocument();
    expect(screen.getByText("Next.js")).toBeInTheDocument();
  });
});
