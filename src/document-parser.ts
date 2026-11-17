import { parsePage } from "./parser";
import { deduplicate, type Option } from "./model";
import {
  isPortalPage,
  parsePortalDocument,
  type TextPage,
} from "./portal-parser";

export function parseDocument(pages: TextPage[], document: string) {
  if (pages.some(isPortalPage)) return parsePortalDocument(pages, document);
  const options: Option[] = [],
    warnings: string[] = [];
  for (const page of pages) {
    const parsed = parsePage(page.tokens, document, page.page);
    options.push(...parsed.options);
    warnings.push(...parsed.warnings.map((w) => `${document}: ${w}`));
  }
  return { options: deduplicate(options), warnings };
}
