/* eslint-disable @next/next/no-img-element */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MarsGallery } from "@/components/nasa/mars-rover/MarsGallery";
import { useMarsImages } from "@/components/nasa/hooks/useMarsImages";
import type { MarsImage } from "@/services/nasa/models/marsImages.interface";

vi.mock("@/components/nasa/hooks/useMarsImages");
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));
vi.mock("@/components/layout/pagination/CustomPagination.components", () => ({
  CustomPagination: ({ currentPage, totalPages, onPageChangeNext }: { currentPage: number; totalPages: number; onPageChangeNext: (p: number) => void }) => (
    <button data-testid="pagination" onClick={() => onPageChangeNext(currentPage + 1)}>
      {currentPage}/{totalPages}
    </button>
  ),
}));

const mockUseMarsImages = vi.mocked(useMarsImages);

const image = (id: string): MarsImage => ({
  id,
  title: `Title ${id}`,
  date: "2021-02-22",
  description: `Description ${id}`,
  thumbnail: `https://images-assets.nasa.gov/image/${id}/${id}~thumb.jpg`,
  image: `https://images-assets.nasa.gov/image/${id}/${id}~small.jpg`,
});

const mockState = (state: Partial<ReturnType<typeof useMarsImages>>) =>
  mockUseMarsImages.mockReturnValue({ data: undefined, isLoading: false, isError: false, ...state } as ReturnType<typeof useMarsImages>);

describe("MarsGallery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows skeletons while loading", () => {
    mockState({ isLoading: true });

    const { container } = render(<MarsGallery rover="curiosity" />);

    expect(container.querySelectorAll('[data-slot="skeleton"], .animate-pulse').length).toBeGreaterThan(0);
  });

  it("shows an error message", () => {
    mockState({ isError: true });

    render(<MarsGallery rover="curiosity" />);

    expect(screen.getByText(/Error cargando imágenes/)).toBeInTheDocument();
  });

  it("shows an empty message when there are no images", () => {
    mockState({ data: { total: 0, items: [] } });

    render(<MarsGallery rover="curiosity" search="nothing" />);

    expect(screen.getByText(/No hay imágenes para esta búsqueda/)).toBeInTheDocument();
  });

  it("requests page 1 with the rover and search", () => {
    mockState({ data: { total: 0, items: [] } });

    render(<MarsGallery rover="spirit" search="dust" />);

    expect(mockUseMarsImages).toHaveBeenCalledWith({ rover: "spirit", page: 1, search: "dust" });
  });

  it("renders a card per image with thumbnail, title and date", () => {
    mockState({ data: { total: 2, items: [image("PIA1"), image("PIA2")] } });

    render(<MarsGallery rover="curiosity" />);

    expect(screen.getByRole("img", { name: "Title PIA1" })).toHaveAttribute("src", image("PIA1").thumbnail);
    expect(screen.getByText("Title PIA2")).toBeInTheDocument();
    expect(screen.getAllByText(/2021-02-22/)).toHaveLength(2);
    expect(screen.getByText("2 imágenes · página 1 de 1")).toBeInTheDocument();
  });

  it("hides the pagination when everything fits in one page", () => {
    mockState({ data: { total: 12, items: [image("PIA1")] } });

    render(<MarsGallery rover="curiosity" />);

    expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
  });

  it("paginates and requests the next page", () => {
    mockState({ data: { total: 25, items: [image("PIA1")] } });

    render(<MarsGallery rover="curiosity" />);
    expect(screen.getByTestId("pagination")).toHaveTextContent("1/3");

    fireEvent.click(screen.getByTestId("pagination"));

    expect(mockUseMarsImages).toHaveBeenLastCalledWith({ rover: "curiosity", page: 2, search: undefined });
    expect(screen.getByTestId("pagination")).toHaveTextContent("2/3");
  });

  it("caps the pages at the API limit", () => {
    mockState({ data: { total: 5000, items: [image("PIA1")] } });

    render(<MarsGallery rover="curiosity" />);

    expect(screen.getByTestId("pagination")).toHaveTextContent("1/100");
  });

  it("opens the detail modal on click and closes it", async () => {
    mockState({ data: { total: 1, items: [image("PIA1")] } });

    render(<MarsGallery rover="curiosity" />);
    expect(screen.queryByText("Description PIA1")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Title PIA1/ }));

    expect(screen.getByText("Description PIA1")).toBeInTheDocument();
    expect(screen.getAllByRole("img").map((img) => img.getAttribute("src"))).toContain(image("PIA1").image);

    fireEvent.click(screen.getByLabelText("Cerrar modal"));

    await waitFor(() => expect(screen.queryByText("Description PIA1")).not.toBeInTheDocument());
  });
});
