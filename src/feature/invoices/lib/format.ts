import type { Invoice } from "../types/result";

const CURRENCY_ALIASES: Record<string, string> = {
  $: "ARS",
  PES: "ARS",
  PESOS: "ARS",
  "U$S": "USD",
  USS: "USD",
  DOL: "USD",
  DOLARES: "USD",
  "DÓLARES": "USD",
};

function normalizeCurrency(currency: string | null) {
  if (!currency) return "ARS";
  const key = currency.trim().toUpperCase();
  return CURRENCY_ALIASES[key] ?? key;
}

export function formatMoney(value: number | null, currency: string | null) {
  if (value === null || value === undefined) return null;
  const code = normalizeCurrency(currency);
  try {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: code,
    }).format(value);
  } catch {
    // código de moneda no reconocido por Intl
    return `${code} ${new Intl.NumberFormat("es-AR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)}`;
  }
}

export function formatNumber(value: number | null) {
  if (value === null || value === undefined) return null;
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(
    value,
  );
}

/** 20123456789 → 20-12345678-9 */
export function formatCuit(taxId: string | null) {
  if (!taxId) return null;
  const digits = taxId.replace(/\D/g, "");
  if (digits.length !== 11) return taxId;
  // guion no separable (U+2011) para que el CUIT no se corte en dos líneas
  return `${digits.slice(0, 2)}‑${digits.slice(2, 10)}‑${digits.slice(10)}`;
}

/** 2024-05-01 → 01/05/2024; cualquier otro formato se muestra tal cual. */
export function formatDate(value: string | null) {
  if (!value) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : value;
}

/** Punto de venta y número con el padding de AFIP: 0001-00001234 */
export function formatInvoiceNumber(
  pointOfSale: string | null,
  invoiceNumber: string | null,
) {
  if (!pointOfSale && !invoiceNumber) return null;
  const pad = (v: string | null, n: number) =>
    v && /^\d+$/.test(v) ? v.padStart(n, "0") : (v ?? "····");
  if (invoiceNumber?.includes("-") && !pointOfSale) return invoiceNumber;
  return `${pad(pointOfSale, 4)}-${pad(invoiceNumber, 8)}`;
}

/** "Factura A" / "FACTURA B" / "C" → "A" | "B" | "C" ... */
export function invoiceLetter(invoiceType: string | null) {
  if (!invoiceType) return null;
  const match = /(?:^|[\s"'(])([ABCEMT])(?:$|[\s"')])/i.exec(
    invoiceType.trim(),
  );
  return match ? match[1].toUpperCase() : null;
}

/** "Factura A" → "Factura", "A" → "Factura" */
export function invoiceKind(invoiceType: string | null) {
  if (!invoiceType) return "Comprobante";
  const kind = invoiceType
    .replace(/(?:^|\s)[ABCEMT]$/i, "")
    .trim()
    .toLowerCase();
  if (!kind) return "Factura";
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

/** Campos del encabezado que la IA no pudo detectar (null). */
export function missingFields(invoice: Invoice) {
  const fields: [string, unknown][] = [
    ["Tipo de comprobante", invoice.invoiceType],
    ["Punto de venta", invoice.pointOfSale],
    ["Número", invoice.invoiceNumber],
    ["Fecha de emisión", invoice.issueDate],
    ["Vencimiento", invoice.dueDate],
    ["Emisor", invoice.issuer.name],
    ["CUIT del emisor", invoice.issuer.taxId],
    ["Condición IVA del emisor", invoice.issuer.taxCondition],
    ["Receptor", invoice.receiver.name],
    ["CUIT del receptor", invoice.receiver.taxId],
    ["Condición IVA del receptor", invoice.receiver.taxCondition],
    ["Moneda", invoice.currency],
    ["Subtotal", invoice.subtotal],
    ["Total", invoice.total],
    ["CAE", invoice.cae],
  ];
  return fields.filter(([, v]) => v === null || v === "").map(([k]) => k);
}
