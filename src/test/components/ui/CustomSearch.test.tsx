import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CustomSearch } from "@/components/ui/CustomSearch";

const setup = () => {
  const onSearch = vi.fn();
  render(<CustomSearch onSearch={onSearch} placeholder="Buscar..." textExample={["crater"]} />);
  return { onSearch, input: screen.getByPlaceholderText("Buscar...") };
};

describe("CustomSearch input spacing", () => {
  it("reserves room for the search button on every screen size", () => {
    const { input } = setup();

    expect(input).toHaveClass("pr-36", "truncate");
    expect(input.className).not.toMatch(/md:pr-/);
  });

  it("reserves extra room for the clear button when there is text", () => {
    const { input, onSearch } = setup();

    fireEvent.change(input, { target: { value: "crater" } });

    expect(onSearch).toHaveBeenCalledWith("crater");
    expect(input).toHaveClass("pr-44");
    expect(input).not.toHaveClass("pr-36");
  });

  it("goes back to the normal spacing after clearing", () => {
    const { input, onSearch } = setup();
    fireEvent.change(input, { target: { value: "crater" } });

    fireEvent.click(screen.getByRole("button", { name: "" }));

    expect(onSearch).toHaveBeenLastCalledWith("");
    expect(input).toHaveClass("pr-36");
  });
});
