// Accept a retail code or the GTIN field of GS1 data. Never open a QR URL
// or forward serial numbers, batch numbers, or arbitrary QR text.
export function readGtin(raw: string): string | undefined {
  const value = raw.trim();
  const digits = /^(?:\d{8}|\d{12,14})$/.test(value) ? value :
    value.match(/^(?:\(01\)|01)(\d{14})/)?.[1] ??
    value.match(/^https:\/\/[^/?#]+\/01\/(\d{14})(?:[/?#]|$)/i)?.[1];
  if (!digits || /^0+$/.test(digits)) return;
  const sum = [...digits].reverse().reduce((n,d,i) => n + Number(d) * (i % 2 ? 3 : 1),0);
  return sum % 10 === 0 ? digits.padStart(14,"0") : undefined;
}
