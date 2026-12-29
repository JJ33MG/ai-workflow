/**
 * Text a stranger typed in a public form, as our automatic mail repeats it (review, 29 Dec): the address in the form need
 * not be the sender's own, so the mail never carries a link, extra lines or a long message written by somebody else.
 */
export function echoText(s: string, max = 200): string {
  const plain = s.replace(/[\s\p{Cc}]+/gu, " ")
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S*/gi, "(link)")
    .replace(/\bwww\.\S+/gi, "(link)")
    .replace(/\b[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}\/\S*/gi, "(link)")
    .trim();
  return plain.length > max ? `${plain.slice(0, max - 1).trimEnd()}…` : plain;
}
