import { z } from "zod";
import { sanitizeClientText } from "@/lib/security/dompurify";
import { sanitizeImageSrc } from "@/lib/security/url";

const cleanText = (min: number, max: number, msg: string) =>
  z
    .string()
    .transform((v) => sanitizeClientText(v))
    .pipe(z.string().min(min, msg).max(max, `Maximum ${max} characters allowed`));

const cleanOptionalText = (max: number) =>
  z
    .string()
    .transform((v) => sanitizeClientText(v))
    .pipe(z.string().max(max, `Maximum ${max} characters allowed`))
    .optional()
    .or(z.literal(""));

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(160),
});

export const checkoutSchema = z.object({
  fullName: cleanText(2, 100, "Full name is required"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s\-()]{7,20}$/, "Enter a valid phone number"),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .max(160)
    .optional()
    .or(z.literal("")),
  city: cleanText(2, 60, "City is required"),
  address: cleanText(8, 300, "Complete street address is required"),
  notes: cleanOptionalText(300),
  paymentMethod: z.literal("COD"),
});

export const orderItemsSchema = z
  .array(
    z.object({
      productId: z.string().trim().min(1).max(64),
      quantity: z.number().int().min(1).max(99),
      color: z.string().trim().max(60).optional(),
      size: z.string().trim().max(30).optional(),
    })
  )
  .min(1)
  .max(50);

export const loginSchema = z.object({
  email: z.string().trim().min(2, "Enter your email or username").max(160),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
});

export const signupSchema = z
  .object({
    name: cleanText(2, 100, "Name must be at least 2 characters"),
    email: z.string().trim().email("Enter a valid email address").max(160),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9\s\-()]{7,20}$/, "Enter a valid phone number"),
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
    confirmPassword: z.string().min(6, "Confirm your password").max(128),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const contactSchema = z.object({
  name: cleanText(2, 100, "Name is required"),
  email: z.string().trim().email("Enter a valid email address").max(160),
  subject: cleanText(3, 120, "Subject is required"),
  message: cleanText(10, 2000, "Message must be at least 10 characters"),
});

export const returnRequestSchema = z.object({
  orderId: cleanText(4, 40, "Order ID is required"),
  email: z.string().trim().email("Enter a valid email address").max(160),
  reason: z.enum([
    "Damaged item",
    "Wrong item received",
    "Size or fit issue",
    "Changed my mind",
    "Other",
  ]),
  details: cleanText(10, 1000, "Please describe the issue (min 10 characters)"),
});

export const productColorSchema = z.object({
  name: cleanText(1, 40, "Colour name required"),
  hex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, "Valid hex colour required"),
});

export const productSchema = z.object({
  name: cleanText(2, 120, "Product name is required"),
  category: cleanText(2, 60, "Category is required"),
  price: z.coerce.number().min(1, "Price must be greater than 0").max(10000000),
  compareAtPrice: z.coerce.number().min(0).max(10000000).optional(),
  tag: cleanOptionalText(24),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative").max(100000),
  description: cleanText(
    10,
    2000,
    "Description must be at least 10 characters"
  ),
  svgKey: cleanText(1, 60, "Product art key is required"),
  images: z
    .array(
      z
        .string()
        .refine((v) => sanitizeImageSrc(v) !== null, "Unsafe image source")
    )
    .max(10)
    .optional(),
  colors: z.array(productColorSchema).max(20).optional(),
  sizes: z.array(cleanText(1, 30, "Invalid size")).max(20).optional(),
});

export const categorySchema = z.object({
  name: cleanText(2, 60, "Category name is required"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  description: cleanText(4, 200, "Description is required"),
  tint: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, "Valid hex tint required"),
});

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Coupon code must be at least 3 characters")
    .max(24)
    .regex(/^[A-Za-z0-9_-]+$/, "Coupon code must be alphanumeric")
    .transform((v) => v.toUpperCase()),
  discountPercent: z.coerce.number().int().min(1).max(90),
  minOrder: z.coerce.number().min(0).max(1000000),
  active: z.boolean(),
});

export const settingsSchema = z.object({
  storeName: cleanText(2, 80, "Store name is required"),
  tagline: cleanText(2, 80, "Tagline is required"),
  freeDeliveryThreshold: z.coerce.number().min(0).max(1000000),
  deliveryFee: z.coerce.number().min(0).max(100000),
  supportEmail: z.string().trim().email("Valid support email required").max(160),
  supportPhone: cleanOptionalText(30),
  address: cleanText(4, 200, "Store address is required"),
  codEnabled: z.boolean(),
  siteBlank: z.boolean().optional(),
});

export const profileSchema = z.object({
  name: cleanText(2, 100, "Full name is required"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s\-()]{7,20}$/, "Enter a valid phone number"),
  email: z.string().trim().email("Enter a valid email address").max(160),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required")
      .max(128),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(128),
    confirmPassword: z
      .string()
      .min(6, "Confirm your new password")
      .max(128),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

export type NewsletterInput = z.infer<typeof newsletterSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export const pushNotificationSchema = z.object({
  title: cleanText(2, 80, "Title is required"),
  body: cleanText(2, 240, "Message is required"),
  url: z
    .string()
    .trim()
    .max(300)
    .regex(/^\/(?![/\\])/, "Use a page on this site, such as /shop"),
});
export type PushNotificationInput = z.infer<typeof pushNotificationSchema>;

export type ContactInput = z.infer<typeof contactSchema>;
export type ReturnRequestInput = z.infer<typeof returnRequestSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type CouponInput = z.infer<typeof couponSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
