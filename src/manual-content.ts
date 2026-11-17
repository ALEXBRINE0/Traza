export type ManualBlock = { type: "heading" | "paragraph"; text: string };
export function manualBlocks(readme: string): ManualBlock[] {
  const start = "<!-- manual:start -->",
    end = "<!-- manual:end -->";
  const a = readme.indexOf(start),
    b = readme.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw Error("El README no contiene el manual de usuario");
  return readme
    .slice(a + start.length, b)
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((part) => ({
      type: part.startsWith("##") ? "heading" : "paragraph",
      text: part
        .replace(/^#{2,3} /, "")
        .replace(/\r?\n/g, " ")
        .trim(),
    }));
}
