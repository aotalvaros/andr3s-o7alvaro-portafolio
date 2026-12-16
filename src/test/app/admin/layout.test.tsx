import AdminLayout from "@/app/admin/layout";
import { afterEach, beforeEach, vi, describe, it, expect } from 'vitest'
import { render, screen } from "@testing-library/react";

vi.mock('@/components/auth/ProtectedRoute', () => ({
    default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

describe("Test AdminLayout component", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("renders children correctly", () => {
        render(<AdminLayout><div>Test Child</div></AdminLayout>);
        expect(screen.getByText("Test Child")).toBeInTheDocument();
    });
    
    it("renders developer information in footer", () => {
        render(<AdminLayout><div>Test Child</div></AdminLayout>);
        const developerInfo = screen.getByTestId("footer-developer");
        expect(developerInfo).toHaveTextContent(`© ${new Date().getFullYear()} Todos los derechos reservados. Desarrollado por Andrés Otalvaro`);
    });

    it("shows the copyright notice only once in footer", () => {
        render(<AdminLayout><div>Test Child</div></AdminLayout>);
        expect(screen.getAllByText(/©/)).toHaveLength(1);
        expect(screen.queryByTestId("footer-construction")).not.toBeInTheDocument();
    });
});
