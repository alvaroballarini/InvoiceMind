import { z } from "zod";

export const InvoiceSchema = z.object({
  invoiceType: z.string().nullable(),

  pointOfSale: z.string().nullable(),
  invoiceNumber: z.string().nullable(),

  issueDate: z.string().nullable(),
  dueDate: z.string().nullable(),

  issuer: z.object({
    name: z.string().nullable(),
    taxId: z.string().nullable(),
    taxCondition: z.string().nullable(),
  }),

  receiver: z.object({
    name: z.string().nullable(),
    taxId: z.string().nullable(),
    taxCondition: z.string().nullable(),
  }),

  currency: z.string().nullable(),

  subtotal: z.number().nullable(),

  taxes: z.array(
    z.object({
      type: z.string(),
      rate: z.number().nullable(),
      amount: z.number(),
    })
  ),

  total: z.number().nullable(),

  cae: z.string().nullable(),

  items: z.array(
    z.object({
      description: z.string(),
      quantity: z.number().nullable(),
      unitPrice: z.number().nullable(),
      total: z.number().nullable(),
    })
  ),
});