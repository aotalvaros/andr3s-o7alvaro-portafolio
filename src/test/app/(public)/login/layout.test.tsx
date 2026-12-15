import LoginLayout, { metadata } from "@/app/(public)/login/layout";
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";

describe("LoginLayout", () => {
  it("should not be indexed by search engines", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.title).toBe("Iniciar sesión");
  });

  it("should render its children", () => {
    render(<LoginLayout><div>Formulario</div></LoginLayout>);

    expect(screen.getByText("Formulario")).toBeInTheDocument();
  });
});
