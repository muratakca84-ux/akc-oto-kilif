import { GUIDES } from "./rehber.js";

export { GUIDES };

// Rehber yayın tarihi (yeni makale eklenince kendi tarihini alır).
export const GUIDES_PUBLISHED = "2026-12-08";

export function getGuide(slug) {
  return GUIDES.find((guide) => guide.slug === slug);
}
