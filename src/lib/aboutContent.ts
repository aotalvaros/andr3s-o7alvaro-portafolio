import sanitizeHtml from "sanitize-html";

export const ABOUT_HTML_URL = "https://s6s2oxgnpnutegmr.public.blob.vercel-storage.com/Texto/sobreMi.html";

// ISR: el HTML remoto se vuelve a pedir como máximo una vez por hora.
const REVALIDATE_SECONDS = 3600;

// Solo lo que necesita un texto con formato. Todo lo demás (script, style, iframe,
// form, svg, atributos on*, etc.) se descarta.
const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["h1", "h2", "h3", "h4", "p", "span", "strong", "em", "b", "i", "ul", "ol", "li", "br", "a"],
  allowedAttributes: {
    "*": ["class"],
    a: ["href", "target", "rel"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
};

/**
 * El HTML remoto está escrito con sintaxis JSX (className, {" "}).
 * Se normaliza a HTML y luego se sanitiza con una lista blanca.
 */
export function sanitizeAboutHtml(rawHtml: string): string {
  const normalized = rawHtml
    .replace(/\bclassName=/g, "class=")
    .replace(/\{\s*" "\s*\}/g, " ");

  return sanitizeHtml(normalized, SANITIZE_OPTIONS);
}

/** Devuelve el HTML de "Sobre mí" ya sanitizado, o null si no se pudo obtener. */
export async function getAboutHtml(): Promise<string | null> {
  try {
    const response = await fetch(ABOUT_HTML_URL, { next: { revalidate: REVALIDATE_SECONDS } });
    if (!response.ok) return null;

    return sanitizeAboutHtml(await response.text());
  } catch {
    return null;
  }
}
