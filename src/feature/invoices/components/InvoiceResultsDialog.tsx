"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Copy,
  FileWarning,
  X,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/lib/utils";
import type { Invoice, InvoiceResult } from "../types/result";
import {
  formatCuit,
  formatDate,
  formatInvoiceNumber,
  formatMoney,
  formatNumber,
  invoiceKind,
  invoiceLetter,
  missingFields,
} from "../lib/format";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  results: InvoiceResult[];
};

export default function InvoiceResultsDialog({
  open,
  onOpenChange,
  results,
}: Props) {
  const [index, setIndex] = useState(0);
  const [copy, setCopy] = useState<{
    id: string;
    status: "copied" | "failed";
  } | null>(null);

  if (!results.length) return null;

  const current = results[Math.min(index, results.length - 1)];
  const hasMany = results.length > 1;
  const copyStatus = copy?.id === current.id ? copy.status : null;
  const okCount = results.filter((r) => r.ok).length;
  const errorCount = results.length - okCount;
  const reviewCount = results.filter(
    (r) => r.ok && missingFields(r.data).length > 0,
  ).length;

  const go = (delta: number) =>
    setIndex((i) => Math.min(Math.max(i + delta, 0), results.length - 1));

  const copyCurrent = async () => {
    if (!current.ok) return;
    const id = current.id;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(current.data, null, 2),
      );
      setCopy({ id, status: "copied" });
    } catch {
      // el navegador puede bloquear el portapapeles (permisos, iframe, http)
      setCopy({ id, status: "failed" });
    }
    setTimeout(() => setCopy((c) => (c?.id === id ? null : c)), 2000);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 min-h-dvh bg-black/70 backdrop-blur-[2px] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          onKeyDown={(e) => {
            if (!hasMany) return;
            if (e.key === "ArrowRight") go(1);
            if (e.key === "ArrowLeft") go(-1);
          }}
          className={cn(
            "fixed inset-0 z-50 flex flex-col bg-card text-card-foreground outline-none",
            "sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2",
            "sm:h-[min(64rem,calc(100dvh-2rem))] sm:w-[min(70rem,calc(100vw-3rem))]",
            "sm:rounded-2xl sm:shadow-2xl sm:shadow-black/60 sm:ring-1 sm:ring-foreground/10",
            "transition-[opacity,scale] duration-200 ease-out data-ending-style:scale-[0.985] data-ending-style:opacity-0 data-starting-style:scale-[0.985] data-starting-style:opacity-0 motion-reduce:transition-none",
          )}
        >
          {/* Encabezado */}
          <header className="flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <Dialog.Title className="text-lg font-semibold tracking-tight">
                Datos extraídos
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-sm text-muted-foreground">
                {summary(okCount, reviewCount, errorCount)}
              </Dialog.Description>
            </div>
            <Dialog.Close
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Cerrar"
                  className="-mr-2 shrink-0"
                />
              }
            >
              <X />
            </Dialog.Close>
          </header>

          {/* Selector en mobile */}
          {hasMany && (
            <nav
              aria-label="Facturas procesadas"
              className="flex gap-2 overflow-x-auto border-b px-4 py-2.5 [scrollbar-width:none] md:hidden"
            >
              {results.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-current={r.id === current.id}
                  className={cn(
                    "flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm ring-1 ring-foreground/10 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    r.id === current.id
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  <StatusDot result={r} />
                  <span className="max-w-40 truncate">{displayName(r)}</span>
                </button>
              ))}
            </nav>
          )}

          <div className="flex min-h-0 flex-1">
            {/* Lista lateral en desktop */}
            {hasMany && (
              <nav
                aria-label="Facturas procesadas"
                className="hidden w-72 shrink-0 flex-col gap-1 overflow-y-auto border-r p-3 md:flex"
              >
                {results.map((r, i) => (
                  <RailItem
                    key={r.id}
                    result={r}
                    selected={r.id === current.id}
                    onSelect={() => setIndex(i)}
                  />
                ))}
              </nav>
            )}

            {/* Detalle */}
            <main className="min-h-0 flex-1 overflow-y-auto bg-background/40 p-4 sm:p-6">
              <div className="mx-auto max-w-3xl">
                {current.ok ? (
                  <InvoiceSheet
                    key={current.id}
                    invoice={current.data}
                    fileName={current.fileName}
                  />
                ) : (
                  <ErrorSheet
                    key={current.id}
                    fileName={current.fileName}
                    error={current.error}
                  />
                )}
              </div>
            </main>
          </div>

          {/* Pie */}
          <footer className="flex items-center justify-between gap-3 border-t px-5 py-3 sm:px-6">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={copyCurrent}
              disabled={!current.ok}
            >
              {copyStatus === "copied" ? <Check /> : <Copy />}
              <span aria-live="polite">
                {copyStatus === "copied"
                  ? "Copiado"
                  : copyStatus === "failed"
                    ? "No se pudo copiar"
                    : "Copiar datos"}
              </span>
            </Button>

            <div className="flex items-center gap-2">
              {hasMany && (
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-lg"
                    onClick={() => go(-1)}
                    disabled={index === 0}
                    aria-label="Factura anterior"
                  >
                    <ChevronLeft />
                  </Button>
                  <span className="min-w-14 text-center text-sm text-muted-foreground tabular-nums">
                    {Math.min(index, results.length - 1) + 1} de{" "}
                    {results.length}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-lg"
                    onClick={() => go(1)}
                    disabled={index >= results.length - 1}
                    aria-label="Factura siguiente"
                  >
                    <ChevronRight />
                  </Button>
                </div>
              )}
              <Dialog.Close
                render={
                  <Button
                    size="lg"
                    className="bg-accent px-4 text-accent-foreground hover:bg-accent/90"
                  />
                }
              >
                Listo
              </Dialog.Close>
            </div>
          </footer>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* ---------- Lista ---------- */

function RailItem({
  result,
  selected,
  onSelect,
}: {
  result: InvoiceResult;
  selected: boolean;
  onSelect: () => void;
}) {
  const total = result.ok
    ? formatMoney(result.data.total, result.data.currency)
    : null;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected}
      className={cn(
        "relative w-full rounded-lg px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "bg-muted" : "hover:bg-muted/50",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-2.5 bottom-2.5 left-0 w-0.5 rounded-full bg-accent transition-opacity",
          selected ? "opacity-100" : "opacity-0",
        )}
      />
      <p className="truncate text-sm font-medium">{displayName(result)}</p>
      <p className="truncate text-xs text-muted-foreground">
        {result.fileName}
      </p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <StatusLabel result={result} />
        {total && (
          <span className="text-sm font-medium tabular-nums">{total}</span>
        )}
      </div>
    </button>
  );
}

function StatusLabel({ result }: { result: InvoiceResult }) {
  if (!result.ok) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-red-400">
        <StatusDot result={result} />
        No se pudo leer
      </span>
    );
  }
  const missing = missingFields(result.data).length;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs",
        missing ? "text-amber-300" : "text-muted-foreground",
      )}
    >
      <StatusDot result={result} />
      {missing
        ? `${missing} ${missing === 1 ? "dato" : "datos"} sin detectar`
        : "Completa"}
    </span>
  );
}

function StatusDot({ result }: { result: InvoiceResult }) {
  const tone = !result.ok
    ? "bg-red-400"
    : missingFields(result.data).length
      ? "bg-amber-300"
      : "bg-emerald-400";
  return (
    <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", tone)} />
  );
}

/* ---------- Hoja de la factura ---------- */

function InvoiceSheet({
  invoice,
  fileName,
}: {
  invoice: Invoice;
  fileName: string;
}) {
  const missing = missingFields(invoice);
  const letter = invoiceLetter(invoice.invoiceType);
  const money = (v: number | null) => formatMoney(v, invoice.currency);

  return (
    <div className="space-y-4">
      {missing.length > 0 && (
        <div
          role="note"
          className="flex gap-3 rounded-lg bg-amber-300/[0.07] px-4 py-3 text-sm ring-1 ring-amber-300/20"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-amber-300" />
          <p className="text-amber-100/90">
            {missing.length === 1
              ? "No se detectó un dato: "
              : `No se detectaron ${missing.length} datos: `}
            <span className="text-amber-100">{joinList(missing)}</span>.
            Verificalos en el PDF original antes de usar esta factura.
          </p>
        </div>
      )}

      <article
        aria-label={`Factura de ${fileName}`}
        className="@container overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
      >
        {/* Emisor | letra | comprobante */}
        <header className="relative grid border-b @2xl:grid-cols-2">
          <div className="p-5 @md:p-7 @2xl:pr-14">
            {/* espacio para el recuadro de la letra cuando va arriba a la derecha */}
            <div className="pr-16 @2xl:pr-0">
              <p className="text-xs text-muted-foreground">Emisor</p>
              <h3 className="mt-1 text-xl leading-tight font-semibold tracking-tight text-balance">
                <Value value={invoice.issuer.name} />
              </h3>
            </div>
            <dl className="mt-4 grid gap-1.5 text-sm">
              <Row label="CUIT" value={formatCuit(invoice.issuer.taxId)} />
              <Row label="Condición IVA" value={invoice.issuer.taxCondition} />
            </dl>
          </div>

          <div className="border-t p-5 @md:p-7 @2xl:border-t-0 @2xl:pl-14">
            <p className="text-xs text-muted-foreground">
              {invoiceKind(invoice.invoiceType)}
            </p>
            <p className="mt-1 text-xl leading-tight font-semibold tracking-tight tabular-nums">
              <Value
                value={formatInvoiceNumber(
                  invoice.pointOfSale,
                  invoice.invoiceNumber,
                )}
              />
            </p>
            <dl className="mt-4 grid gap-1.5 text-sm">
              <Row label="Emisión" value={formatDate(invoice.issueDate)} />
              <Row label="Vencimiento" value={formatDate(invoice.dueDate)} />
            </dl>
          </div>

          {/* Línea divisoria y recuadro con la letra, como en el comprobante impreso */}
          <span
            aria-hidden
            className="absolute top-0 bottom-0 left-1/2 hidden w-px bg-border @2xl:block"
          />
          <div
            className={cn(
              "absolute top-0 right-5 flex w-14 flex-col items-center rounded-b-lg border-x border-b bg-card pt-2 pb-1.5",
              "border-foreground/25 @md:right-7 @2xl:right-auto @2xl:left-1/2 @2xl:-translate-x-1/2",
            )}
            title={invoice.invoiceType ?? "Tipo de comprobante no detectado"}
          >
            <span
              className={cn(
                "text-3xl leading-none font-semibold",
                !letter && "text-amber-300",
              )}
            >
              {letter ?? "?"}
            </span>
            <span className="sr-only">
              {letter
                ? `Comprobante tipo ${letter}`
                : "Tipo de comprobante no detectado"}
            </span>
          </div>
        </header>

        {/* Receptor */}
        <section
          aria-label="Receptor"
          className="grid gap-4 border-b p-5 @md:px-7 @2xl:grid-cols-[1fr_auto] @2xl:items-end"
        >
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Facturado a</p>
            <p className="mt-1 font-medium">
              <Value value={invoice.receiver.name} />
            </p>
          </div>
          <dl className="grid gap-1.5 text-sm @2xl:min-w-64">
            <Row label="CUIT" value={formatCuit(invoice.receiver.taxId)} />
            <Row label="Condición IVA" value={invoice.receiver.taxCondition} />
          </dl>
        </section>

        {/* Detalle */}
        <section aria-label="Detalle" className="px-5 pt-5 @md:px-7">
          {invoice.items.length ? (
            <>
              {/* Lista apilada en pantallas angostas */}
              <ul className="divide-y divide-border/70 border-t border-border/70 text-sm tabular-nums @md:hidden">
                {invoice.items.map((item, i) => (
                  <li key={i} className="py-3">
                    <p>{item.description}</p>
                    <div className="mt-1 flex items-baseline justify-between gap-4">
                      <span className="text-muted-foreground">
                        <Value value={formatNumber(item.quantity)} compact /> ×{" "}
                        <Value value={money(item.unitPrice)} compact />
                      </span>
                      <span className="font-medium">
                        <Value value={money(item.total)} compact />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="hidden @md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-muted-foreground">
                      <th className="pb-2 text-left font-normal">
                        Descripción
                      </th>
                      <th className="w-16 pb-2 text-right font-normal">
                        Cant.
                      </th>
                      <th className="w-32 pb-2 text-right font-normal">
                        Precio unit.
                      </th>
                      <th className="w-32 pb-2 text-right font-normal">
                        Importe
                      </th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {invoice.items.map((item, i) => (
                      <tr key={i} className="border-t border-border/70">
                        <td className="py-2.5 pr-4 align-top">
                          {item.description}
                        </td>
                        <td className="py-2.5 text-right align-top">
                          <Value value={formatNumber(item.quantity)} compact />
                        </td>
                        <td className="py-2.5 text-right align-top">
                          <Value value={money(item.unitPrice)} compact />
                        </td>
                        <td className="py-2.5 text-right align-top font-medium">
                          <Value value={money(item.total)} compact />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              No se detectaron ítems en esta factura.
            </p>
          )}
        </section>

        {/* Totales */}
        <section
          aria-label="Totales"
          className="flex justify-end px-5 pt-4 pb-6 @md:px-7"
        >
          <dl className="w-full text-sm tabular-nums @md:w-80">
            <div className="flex justify-between gap-4 py-1">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd>
                <Value value={money(invoice.subtotal)} />
              </dd>
            </div>
            {invoice.taxes.map((tax, i) => (
              <div key={i} className="flex justify-between gap-4 py-1">
                <dt className="text-muted-foreground">
                  {tax.type}
                  {tax.rate !== null && ` ${formatNumber(tax.rate)}%`}
                </dt>
                <dd>{money(tax.amount)}</dd>
              </div>
            ))}
            <div className="mt-2 flex items-baseline justify-between gap-4 border-t pt-3">
              <dt className="font-medium">Total</dt>
              <dd className="text-2xl font-semibold tracking-tight">
                <Value value={money(invoice.total)} />
              </dd>
            </div>
          </dl>
        </section>

        {/* CAE */}
        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t bg-muted/30 px-5 py-3.5 text-sm @md:px-7">
          <div className="flex items-baseline gap-2">
            <span className="text-muted-foreground">CAE</span>
            <span className="font-medium tabular-nums">
              <Value value={invoice.cae} />
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            Moneda: <Value value={invoice.currency} />
          </span>
        </footer>
      </article>
    </div>
  );
}

function ErrorSheet({ fileName, error }: { fileName: string; error: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl bg-card px-6 py-14 text-center ring-1 ring-foreground/10">
      <div className="rounded-full bg-red-400/10 p-3">
        <FileWarning className="size-6 text-red-400" />
      </div>
      <h3 className="mt-4 text-lg font-semibold tracking-tight">
        No se pudo leer este archivo
      </h3>
      <p className="mt-1 max-w-md text-sm break-all text-muted-foreground">
        {fileName}
      </p>
      <p className="mt-5 max-w-md rounded-lg bg-muted/60 px-4 py-3 text-sm">
        {error}
      </p>
      <p className="mt-5 max-w-sm text-sm text-muted-foreground">
        Verificá que sea un PDF con texto seleccionable y volvé a subirlo. Las
        demás facturas no se ven afectadas.
      </p>
    </div>
  );
}

/* ---------- Piezas ---------- */

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex gap-4">
      <dt className="w-28 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 tabular-nums">
        <Value value={value} />
      </dd>
    </div>
  );
}

/** Muestra el valor o una marca "Sin dato" cuando la IA no lo detectó. */
function Value({
  value,
  compact = false,
}: {
  value: string | null | undefined;
  compact?: boolean;
}) {
  if (value !== null && value !== undefined && value !== "")
    return <>{value}</>;
  return (
    <span
      title="No se encontró en el PDF"
      className="inline-flex items-center gap-1 align-baseline text-[0.8125rem] font-normal tracking-normal text-amber-300"
    >
      {compact ? "—" : "Sin dato"}
      <span className="sr-only"> (no se encontró en el PDF)</span>
    </span>
  );
}

/* ---------- Helpers ---------- */

function displayName(r: InvoiceResult) {
  if (r.ok && r.data.issuer.name) return r.data.issuer.name;
  return r.fileName.replace(/\.pdf$/i, "");
}

function joinList(items: string[]) {
  // "Fecha de emisión" → "fecha de emisión", pero las siglas (CUIT, CAE) quedan igual
  const lower = items.map((s, i) =>
    i === 0 || /^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1),
  );
  if (lower.length === 1) return lower[0];
  return `${lower.slice(0, -1).join(", ")} y ${lower.at(-1)}`;
}

function summary(ok: number, review: number, errors: number) {
  if (!ok) {
    return errors === 1
      ? "No se pudo leer el archivo."
      : `No se pudo leer ninguno de los ${errors} archivos.`;
  }
  const parts: string[] = [];
  parts.push(
    ok === 1 ? "Se procesó 1 factura" : `Se procesaron ${ok} facturas`,
  );
  if (review) {
    parts.push(
      review === 1
        ? "1 tiene datos sin detectar"
        : `${review} tienen datos sin detectar`,
    );
  }
  let text = parts.join(" y ");
  if (errors) {
    text += `. ${errors === 1 ? "1 archivo no se pudo leer" : `${errors} archivos no se pudieron leer`}`;
  }
  return `${text}.`;
}
