/**
 * Header-field extraction shared by every credit-card statement parser (issuer, masked card
 * number, statement period, due amounts/date). Every issuer prints these as free text near the
 * top of the statement rather than inside the transaction table, so this works off the full
 * extracted text regardless of which parser reconstructs the transaction rows below it.
 */

export function extractCardNumber(text: string): string | undefined {
  const match = text.match(/Card\s*Number\s*[\r\n]*\s*([\dX]{4}[\dX\-]{6,20}[\dX]{4})/i);
  return match ? match[1] : undefined;
}

export function detectIssuer(text: string): string | undefined {
  const match = text.match(
    /(?:BOBCARD|OneCard|HDFC Bank|ICICI Bank|SBI Card|Axis Bank|Kotak Mahindra Bank|American Express|Amex)/i,
  );
  return match ? match[0] : undefined;
}

export function extractStatementPeriod(text: string): { from: string; to: string } | undefined {
  const match = text.match(/\((\d{1,2}\s+\w+\s+\d{4})\s*-\s*(\d{1,2}\s+\w+\s+\d{4})\)/);
  if (!match) return undefined;

  const parse = (s: string) => {
    const d = new Date(s);
    return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
  };
  const from = parse(match[1]);
  const to = parse(match[2]);
  return from && to ? { from, to } : undefined;
}

export function extractLabeledAmount(text: string, label: RegExp): number | undefined {
  const labelMatch = text.match(label);
  if (!labelMatch) return undefined;

  const after = text.slice(
    labelMatch.index! + labelMatch[0].length,
    labelMatch.index! + labelMatch[0].length + 60,
  );
  const amountMatch = after.match(/([\d,]+\.\d{2})/);
  return amountMatch ? parseAmount(amountMatch[1]) : undefined;
}

export function extractPaymentDueDate(text: string): string | undefined {
  const match = text.match(/Payment\s*Due\s*Date\s*[\r\n]*\s*(\d{1,2}\s+\w+\s+\d{4})/i);
  if (!match) return undefined;
  const d = new Date(match[1]);
  return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
}

export function parseAmount(amountStr: string): number {
  const cleaned = amountStr.replace(/[$,£€₹]/g, '').trim();
  return parseFloat(cleaned) || 0;
}
