/* eslint-disable @next/next/no-img-element */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MarsImageDetail } from "@/components/nasa/mars-rover/MarsImageDetail";
import type { MarsImage } from "@/services/nasa/models/marsImages.interface";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const image: MarsImage = {
  id: "PIA24546",
  title: "Perseverance's First Selfie",
  date: "2021-04-07",
  description: "Line one\nLine two",
  thumbnail: "https://images-assets.nasa.gov/image/PIA24546/PIA24546~thumb.jpg",
  image: "https://images-assets.nasa.gov/image/PIA24546/PIA24546~small.jpg",
};

describe("MarsImageDetail", () => {
  it("shows the large image, title, date, id and description", () => {
    render(<MarsImageDetail image={image} />);

    expect(screen.getByRole("img", { name: image.title })).toHaveAttribute("src", image.image);
    expect(screen.getByRole("heading", { name: image.title })).toBeInTheDocument();
    expect(screen.getByText(/2021-04-07 · PIA24546/)).toBeInTheDocument();
    expect(screen.getByText(/Line one/)).toBeInTheDocument();
  });

  it("links to the NASA page in a new tab without opener access", () => {
    render(<MarsImageDetail image={image} />);

    const link = screen.getByRole("link", { name: /NASA Image Library/ });
    expect(link).toHaveAttribute("href", "https://images.nasa.gov/details/PIA24546");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("encodes the id so it cannot change the link path", () => {
    render(<MarsImageDetail image={{ ...image, id: "../x?y=1#z" }} />);

    expect(screen.getByRole("link")).toHaveAttribute("href", "https://images.nasa.gov/details/..%2Fx%3Fy%3D1%23z");
  });

  it("renders HTML in the description as plain text", () => {
    const { container } = render(<MarsImageDetail image={{ ...image, description: '<img src=x onerror="alert(1)">' }} />);

    expect(screen.getByText('<img src=x onerror="alert(1)">')).toBeInTheDocument();
    expect(container.querySelector('img[onerror]')).toBeNull();
  });

  it("omits the description when it is empty", () => {
    const { container } = render(<MarsImageDetail image={{ ...image, description: "" }} />);

    expect(container.querySelectorAll("p")).toHaveLength(1);
  });
});
