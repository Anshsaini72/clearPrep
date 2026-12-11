export type LibraryDocument = {
  id: string;
  title: string;
  module: string;
  subject?: string;
  type: "DPP_PDF" | "MOCK_TEST_PDF";
  url: string;
  fileName: string;
};

export function normalizeResourceTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/\.pdf$/i, "")
    .replace(/\s+(?:pdf|answer\s+sheet|solutions?)$/i, "")
    .replace(/\s+[—–-]\s+.*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}
