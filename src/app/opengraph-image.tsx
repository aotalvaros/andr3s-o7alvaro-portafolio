import { ImageResponse } from "next/og";
import { SITE } from "@/constants/site.constants";

export const alt = `${SITE.name} | Desarrollador Frontend`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Colores del tema oscuro de globals.css (oklch convertido a hex para next/og).
const COLORS = {
  background: "#003366",
  primary: "#3d8ef5",
  secondary: "#00c4d4",
  accent: "#9b6bff",
};

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          backgroundColor: COLORS.background,
          backgroundImage: `radial-gradient(circle at 15% 20%, ${COLORS.primary}55, transparent 45%), radial-gradient(circle at 85% 80%, ${COLORS.accent}55, transparent 45%)`,
          color: "white",
        }}
      >
        <div style={{ fontSize: 32, color: "#cbd5e1", marginBottom: 16 }}>Hola, soy</div>
        <div
          style={{
            fontSize: 96,
            fontWeight: 700,
            backgroundImage: `linear-gradient(90deg, ${COLORS.primary}, ${COLORS.secondary}, ${COLORS.accent})`,
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          {SITE.name}
        </div>
        <div style={{ fontSize: 40, marginTop: 24 }}>{SITE.jobTitle}</div>
        <div style={{ display: "flex", gap: 16, marginTop: 48, fontSize: 28 }}>
          {["React", "Next.js", "TypeScript", "TailwindCSS"].map((tech) => (
            <div
              key={tech}
              style={{
                padding: "8px 20px",
                borderRadius: 16,
                border: `2px solid ${COLORS.primary}`,
                background: "rgba(255, 255, 255, 0.08)",
              }}
            >
              {tech}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
