import { vi, describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { About } from '@/components/sections/about';
import { getAboutHtml } from "@/lib/aboutContent";

vi.mock("@/components/ui/ScrollReveal", () => ({
    ScrollReveal: ({ children }: { children: React.ReactNode }) => (<div>{children}</div>),
}));

vi.mock("@/lib/aboutContent", () => ({
    getAboutHtml: vi.fn(),
}));

const mockGetAboutHtml = vi.mocked(getAboutHtml);

// About es un Server Component async: se resuelve primero y luego se renderiza.
const setUp = async () => {
    render(await About());
};

describe("About Test", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockGetAboutHtml.mockResolvedValue('<p>Contenido de prueba</p>');
    });

    it("should render About section with the remote content", async () => {
        await setUp();

        expect(screen.getByTestId("about-section")).toBeInTheDocument();
        expect(screen.getByText("Contenido de prueba")).toBeInTheDocument();
        expect(mockGetAboutHtml).toHaveBeenCalledTimes(1);
    });

    it("should render profile image", async () => {
        await setUp();

        expect(screen.getByAltText("Foto de Andrés")).toBeInTheDocument();
    });

    it("should render the CV download link", async () => {
        await setUp();

        expect(screen.getByRole("link", { name: /Curriculum Vitae/i })).toHaveAttribute("rel", "noopener noreferrer");
    });

    it("should render technologies badges", async () => {
        await setUp();

        const technologies = screen.getAllByText(/React|Next\.js|TypeScript|TailwindCSS|Vitest|Unit Testing|React Testing Library|AWS|Azure|Git|SQL/i);
        expect(technologies).toHaveLength(11);
    });

    it("should show a remote content error if the content is not available", async () => {
        mockGetAboutHtml.mockResolvedValue(null);

        await setUp();

        expect(screen.getByText(/Ocurrió un error nuestro/i)).toBeInTheDocument();
        expect(screen.queryByText("Contenido de prueba")).not.toBeInTheDocument();
    });
});
