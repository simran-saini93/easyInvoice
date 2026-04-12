import { z } from "zod";

// Logo schema
const logoSchema = z.object({
  type: z.enum(["text", "image"]),
  text: z.string().optional(),
  image: z.string().nullable().optional(),
});

// Party schema (for 'from' business)
const partySchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Invalid email").or(z.literal("")).optional(),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
});

// Client schema (for 'to' customer) - extended with business name and customer ID
const clientSchema = z.object({
  name: z.string().trim().min(1, "Client name is required"),
  businessName: z.string().trim().optional(),
  customerId: z.string().trim().optional(),
  email: z.string().trim().email("Invalid email").or(z.literal("")).optional(),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
});

// Line item schema
const itemSchema = z.object({
  id: z.number(),
  description: z.string().trim().min(1, "Item description is required"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  rate: z.number().min(0, "Rate must be >= 0"),
  isCustom: z.boolean().optional().default(false),
});

// Main invoice schema
export const invoiceSchema = z.object({
  invoiceNumber: z.string().trim().min(1, "Invoice number is required"),
  date: z.string().min(1, "Date is required"),
  dueDate: z.string().optional(),
  showDueDate: z.boolean(),
  logo: logoSchema,
  from: partySchema,
  to: clientSchema,
  items: z.array(itemSchema).min(1, "Add at least one item"),
  taxRate: z.number().min(0).max(100),
  discountRate: z.number().min(0).max(100),
  notes: z.string().optional(),
  terms: z.string().optional(),
}).superRefine((data, ctx) => {
  // Validate due date if enabled
  if (data.showDueDate && !data.dueDate) {
    ctx.addIssue({
      code: "custom",
      path: ["dueDate"],
      message: "Due date is required when enabled",
    });
  }

  // Validate logo based on type
  if (data.logo.type === "text") {
    if (!data.logo.text || data.logo.text.trim().length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["logo", "text"],
        message: "Logo text is required",
      });
    }
  }
  
  if (data.logo.type === "image") {
    if (!data.logo.image) {
      ctx.addIssue({
        code: "custom",
        path: ["logo", "image"],
        message: "Logo image is required",
      });
    }
  }

  // Validate that due date is after invoice date
  if (data.showDueDate && data.dueDate && data.date) {
    const invoiceDate = new Date(data.date);
    const dueDate = new Date(data.dueDate);
    
    if (dueDate < invoiceDate) {
      ctx.addIssue({
        code: "custom",
        path: ["dueDate"],
        message: "Due date must be after invoice date",
      });
    }
  }
});

// Service schema for saved services
export const serviceSchema = z.object({
  id: z.number(),
  name: z.string().trim().min(1, "Service name is required"),
  rate: z.number().min(0, "Rate must be >= 0"),
});

// Client schema for saved clients
export const savedClientSchema = z.object({
  id: z.number(),
  name: z.string().trim().min(1, "Client name is required"),
  businessName: z.string().trim().optional(),
  customerId: z.string().trim().optional(),
  email: z.string().trim().email("Invalid email").or(z.literal("")).optional(),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
});
