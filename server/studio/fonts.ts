// Fontes testadas no Google Fonts, com a especificação de pesos que cada uma aceita.
// Fontes fora desta lista também funcionam: pedimos só o peso padrão.
export const FONT_CATALOG: Record<string, { spec: string; tipo: "serifa" | "sem serifa" | "display" | "mono" }> = {
  Fraunces: { spec: "ital,opsz,wght@0,9..144,300..900;1,9..144,300..900", tipo: "serifa" },
  "Instrument Serif": { spec: "ital@0;1", tipo: "serifa" },
  "Playfair Display": { spec: "ital,wght@0,400..900;1,400..900", tipo: "serifa" },
  "DM Serif Display": { spec: "ital@0;1", tipo: "serifa" },
  "Cormorant Garamond": { spec: "ital,wght@0,300..700;1,300..700", tipo: "serifa" },
  "Libre Caslon Text": { spec: "ital,wght@0,400..700;1,400..700", tipo: "serifa" },
  Newsreader: { spec: "ital,opsz,wght@0,6..72,200..800;1,6..72,200..800", tipo: "serifa" },
  Lora: { spec: "ital,wght@0,400..700;1,400..700", tipo: "serifa" },
  Inter: { spec: "ital,opsz,wght@0,14..32,100..900;1,14..32,100..900", tipo: "sem serifa" },
  "DM Sans": { spec: "ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000", tipo: "sem serifa" },
  Manrope: { spec: "wght@200..800", tipo: "sem serifa" },
  "Space Grotesk": { spec: "wght@300..700", tipo: "sem serifa" },
  "Work Sans": { spec: "ital,wght@0,100..900;1,100..900", tipo: "sem serifa" },
  Archivo: { spec: "ital,wdth,wght@0,62..125,100..900;1,62..125,100..900", tipo: "sem serifa" },
  "Bricolage Grotesque": { spec: "opsz,wdth,wght@12..96,75..100,200..800", tipo: "display" },
  "Anton": { spec: "", tipo: "display" },
  "Bebas Neue": { spec: "", tipo: "display" },
  Syne: { spec: "wght@400..800", tipo: "display" },
  Unbounded: { spec: "wght@200..900", tipo: "display" },
  "JetBrains Mono": { spec: "ital,wght@0,100..800;1,100..800", tipo: "mono" },
  "IBM Plex Mono": { spec: "ital,wght@0,400;0,600;1,400", tipo: "mono" },
};

export function googleFontsHref(families: string[]): string {
  const unique = [...new Set(families.filter(Boolean))];
  const params = unique
    .map((name) => {
      const spec = FONT_CATALOG[name]?.spec;
      const family = name.trim().replace(/ /g, "+");
      return `family=${family}${spec ? `:${spec}` : ""}`;
    })
    .join("&");
  return `https://fonts.googleapis.com/css2?${params}&display=block`;
}
