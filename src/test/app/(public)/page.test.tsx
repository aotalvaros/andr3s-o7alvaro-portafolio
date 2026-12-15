import Home, { metadata } from "@/app/(public)/page";
import { SITE, SITE_URL } from "@/constants/site.constants";
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import React from "react";

vi.mock("@/components/sections/about", () => ({
    About: () => <div data-testid="about-section">About Section</div>,
}));

vi.mock("@/components/sections/hero", () => ({
    Hero: () => <div data-testid="hero-section">Hero Section</div>,
}));

vi.mock("@/components/sections/skills", () => ({
    Skills: () => <div data-testid="skills-section">Skills Section</div>,
}));

vi.mock("../../../components/ui/ScrollProgress", () => ({
    ScrollProgress: () => <div data-testid="scroll-progress">Scroll Progress</div>,
}));

vi.mock("@/components/contact/ContactForm", () => ({
    ContactForm: () => <div data-testid="contact-form">Contact Form</div>,
}));

describe("Home component", () => {

    afterEach(() => {
        vi.clearAllMocks();
    });

    it("renders all main sections", () => {
        render(<Home />);
        expect(screen.getByTestId("hero-section")).toBeInTheDocument();
        expect(screen.getByTestId("skills-section")).toBeInTheDocument();
        expect(screen.getByTestId("about-section")).toBeInTheDocument();
        expect(screen.getByTestId("contact-form")).toBeInTheDocument();
    });

    it("sets the canonical URL of the home page", () => {
        expect(metadata.alternates).toEqual({ canonical: "/" });
    });

    describe("JSON-LD", () => {
        const getJsonLdScript = (container: HTMLElement) =>
            container.querySelector('script[type="application/ld+json"]');

        it("renders Person structured data with the social profiles", () => {
            const { container } = render(<Home />);

            const data = JSON.parse(getJsonLdScript(container)?.innerHTML ?? "{}");
            expect(data).toMatchObject({
                "@context": "https://schema.org",
                "@type": "Person",
                name: SITE.name,
                url: SITE_URL,
                sameAs: [SITE.github, SITE.linkedin],
            });
        });

        it("escapes '<' so the JSON cannot close the script tag", async () => {
            vi.resetModules();
            vi.doMock("@/constants/site.constants", async (importOriginal) => {
                const original = await importOriginal<typeof import("@/constants/site.constants")>();
                return { ...original, SITE: { ...original.SITE, name: '</script><script>alert(1)</script>' } };
            });
            const { default: HomeWithPayload } = await import("@/app/(public)/page");

            const { container } = render(<HomeWithPayload />);
            const script = getJsonLdScript(container);

            expect(script?.innerHTML).not.toContain("<");
            expect(JSON.parse(script?.innerHTML ?? "{}").name).toBe('</script><script>alert(1)</script>');
            vi.doUnmock("@/constants/site.constants");
        });
    });
});