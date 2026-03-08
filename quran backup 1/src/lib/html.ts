export const sanitizeTranslationHtml = (raw?: string): string => {
  if (!raw) return "";
  let s = raw;
  s = s.replace(
    /<sup\s+[^>]*foot_note\s*=\s*"?(\d+)"?\s*>\s*([\s\S]*?)\s*<\/sup>/gi,
    (_m, id: string, inner: string) =>
      `<sup title="Footnote ${id}" class="align-super text-xs text-zinc-400 ml-1">${inner}</sup>`
  );
  s = s.replace(
    /<sup\s*>\s*([\s\S]*?)\s*<\/sup>/gi,
    (_m, inner: string) => `<sup class="align-super text-xs text-zinc-400 ml-1">${inner}</sup>`
  );
  s = s.replace(/<(?!\/?sup\b)[^>]+>/gi, "");
  return s;
};
