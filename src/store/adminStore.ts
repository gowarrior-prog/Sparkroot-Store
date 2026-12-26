"use client";

import { create } from "zustand";
import { CATEGORIES } from "@/data/categories";
import type {
  Category,
  ContactMessage,
  CustomerRecord,
  Product,
  ReturnRequest,
  StoreSettings,
} from "@/types/store";

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "SparkRoot",
  tagline: "Everything Store",
  freeDeliveryThreshold: 3000,
  deliveryFee: 250,
  supportEmail: "hello@sparkroot.pk",
  supportPhone: "",
  address: "Lahore, Pakistan",
  codEnabled: true,
  siteBlank: false,
};

interface AdminState {
  products: Product[];
  categories: Category[];
  customers: CustomerRecord[];
  messages: ContactMessage[];
  returns: ReturnRequest[];
  settings: StoreSettings;
  isLoadingProducts: boolean;
  hasHydratedCatalog: boolean;
  hydrateCatalog: (products: Product[], categories?: Category[]) => void;
  /** "card" leaves out descriptions and extra photos; admin needs "full". */
  fetchProducts: (view?: "card" | "full") => Promise<void>;
  fetchCategories: () => Promise<void>;
  fetchStorefrontMeta: () => Promise<void>;
  fetchAdminInbox: () => Promise<void>;
  addProduct: (product: Product) => void;
  createProduct: (input: {
    name: string;
    category: string;
    price: number;
    compareAtPrice?: number;
    tag?: string;
    stock: number;
    description: string;
    svgKey: string;
    images?: string[];
    colors?: Array<{ name: string; hex: string }>;
    sizes?: string[];
  }) => Promise<Product>;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  editProduct: (
    id: string,
    patch: Partial<{
      name: string;
      category: string;
      price: number;
      compareAtPrice?: number;
      tag?: string;
      stock: number;
      description: string;
      svgKey: string;
      images?: string[];
      colors?: Array<{ name: string; hex: string }>;
      sizes?: string[];
    }>
  ) => Promise<Product>;
  deleteProduct: (id: string) => void;
  removeProduct: (id: string) => Promise<void>;
  addCategory: (category: Category) => void;
  createCategory: (input: {
    name: string;
    slug: string;
    description: string;
    tint: string;
  }) => Promise<Category>;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  removeCategory: (id: string) => Promise<void>;
  addMessage: (message: ContactMessage) => void;
  markMessageReplied: (id: string, replyText?: string) => void;
  addReturn: (ret: ReturnRequest) => void;
  updateReturnStatus: (id: string, status: ReturnRequest["status"]) => void;
  updateSettings: (patch: Partial<StoreSettings>) => void;
}

export const useAdminStore = create<AdminState>()((set, get) => ({
      products: [],
      categories: CATEGORIES,
      customers: [],
      messages: [],
      returns: [],
      settings: DEFAULT_SETTINGS,
      isLoadingProducts: false,
      hasHydratedCatalog: false,

      hydrateCatalog: (products, categories) => {
        set((state) => {
          const nextCategories =
            categories && categories.length > 0
              ? Array.from(
                  new Map(
                    [...CATEGORIES, ...categories].map((c) => [c.slug, c])
                  ).values()
                )
              : state.categories;
          return {
            products: products.length > 0 ? products : state.products,
            categories: nextCategories,
            hasHydratedCatalog: true,
          };
        });
      },

      fetchProducts: async (view = "full") => {
        set({ isLoadingProducts: true });
        try {
          const res = await fetch(`/api/products?limit=100&view=${view}`, {
            cache: "no-store",
          });
          if (!res.ok) return;
          const json = (await res.json()) as { products?: Product[] };
          if (Array.isArray(json.products)) {
            set({ products: json.products });
          }
        } catch {
          // Keep local persisted products when DB is offline
        } finally {
          set({ isLoadingProducts: false });
        }
      },

      fetchCategories: async () => {
        try {
          const res = await fetch("/api/categories", { cache: "no-store" });
          if (!res.ok) return;
          const json = (await res.json()) as { categories?: Category[] };
          if (Array.isArray(json.categories) && json.categories.length > 0) {
            const bySlug = new Map<string, Category>();
            for (const c of CATEGORIES) bySlug.set(c.slug, c);
            for (const c of json.categories) bySlug.set(c.slug, c);
            set({ categories: Array.from(bySlug.values()) });
          }
        } catch {
          // Keep existing categories if DB is not yet migrated
        }
      },

      fetchStorefrontMeta: async () => {
        try {
          const setRes = await fetch("/api/settings", { cache: "no-store" });
          if (setRes.ok) {
            const { settings } = (await setRes.json()) as {
              settings?: StoreSettings | null;
            };
            if (settings) set({ settings });
          }
        } catch {
          // Ignore when DB is offline
        }
      },

      fetchAdminInbox: async () => {
        try {
          const [custRes, msgRes, retRes] = await Promise.all([
            fetch("/api/auth", { cache: "no-store" }),
            fetch("/api/messages", { cache: "no-store" }),
            fetch("/api/returns", { cache: "no-store" }),
          ]);
          if (custRes.ok) {
            const { customers } = (await custRes.json()) as {
              customers?: CustomerRecord[];
            };
            if (Array.isArray(customers)) set({ customers });
          }
          if (msgRes.ok) {
            const { messages } = (await msgRes.json()) as {
              messages?: ContactMessage[];
            };
            if (Array.isArray(messages)) set({ messages });
          }
          if (retRes.ok) {
            const { returns } = (await retRes.json()) as {
              returns?: ReturnRequest[];
            };
            if (Array.isArray(returns)) set({ returns });
          }
        } catch {
          // Ignore when DB is offline
        }
      },

      addProduct: (product) =>
        set({ products: [product, ...get().products] }),

      createProduct: async (input) => {
        const categorySlug =
          get().categories.find(
            (c) => c.name.toLowerCase() === input.category.toLowerCase()
          )?.slug ??
          input.category
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-");

        const tempId = `prod-${Date.now()}`;
        const optimisticProduct: Product = {
          id: tempId,
          slug: `${input.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`,
          name: input.name,
          category: input.category,
          categorySlug,
          price: Math.round(input.price),
          compareAtPrice:
            input.compareAtPrice && input.compareAtPrice > 0
              ? Math.round(input.compareAtPrice)
              : undefined,
          tag: input.tag || undefined,
          isNewArrival: true,
          isBestSeller: false,
          tileBg: "#EEEEEA",
          darkTileBg: "#16181D",
          svgKey: input.svgKey,
          images: input.images ?? [],
          colors: input.colors ?? [],
          sizes: input.sizes ?? [],
          description: input.description,
          stock: input.stock,
        };

        // Instant UI update
        set({ products: [optimisticProduct, ...get().products] });

        // Sync to DB in background
        void fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        })
          .then(async (res) => {
            if (!res.ok) return;
            const { product } = (await res.json()) as { product: Product };
            set({
              products: get().products.map((p) =>
                p.id === tempId
                  ? {
                      ...product,
                      images:
                        product.images && product.images.length > 0
                          ? product.images
                          : optimisticProduct.images,
                      colors:
                        product.colors && product.colors.length > 0
                          ? product.colors
                          : optimisticProduct.colors,
                      sizes:
                        product.sizes && product.sizes.length > 0
                          ? product.sizes
                          : optimisticProduct.sizes,
                    }
                  : p
              ),
            });
          })
          .catch(() => {});

        return optimisticProduct;
      },

      updateProduct: (id, patch) =>
        set({
          products: get().products.map((p) =>
            p.id === id ? { ...p, ...patch } : p
          ),
        }),

      editProduct: async (id, patch) => {
        const existing = get().products.find((p) => p.id === id);
        const categorySlug = patch.category
          ? get().categories.find(
              (c) => c.name.toLowerCase() === patch.category?.toLowerCase()
            )?.slug ??
            patch.category
              .toLowerCase()
              .trim()
              .replace(/[^a-z0-9]+/g, "-")
          : existing?.categorySlug;

        const updatedLocal: Product = {
          ...(existing as Product),
          ...patch,
          ...(categorySlug ? { categorySlug } : {}),
        };

        const res = await fetch(`/api/products/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Failed to update product");
        }
        set({
          products: get().products.map((p) => (p.id === id ? updatedLocal : p)),
        });

        return updatedLocal;
      },

      deleteProduct: (id) =>
        set({ products: get().products.filter((p) => p.id !== id) }),

      removeProduct: async (id) => {
        const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Failed to delete product");
        }
        set({ products: get().products.filter((p) => p.id !== id) });
      },

      addCategory: (category) =>
        set({ categories: [...get().categories, category] }),

      createCategory: async (input) => {
        const res = await fetch("/api/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Failed to create category");
        }
        const { category } = (await res.json()) as { category: Category };
        set({ categories: [...get().categories, category] });
        return category;
      },

      updateCategory: (id, patch) =>
        set({
          categories: get().categories.map((c) =>
            c.id === id ? { ...c, ...patch } : c
          ),
        }),

      deleteCategory: (id) =>
        set({ categories: get().categories.filter((c) => c.id !== id) }),

      removeCategory: async (id) => {
        const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Failed to delete category");
        }
        set({ categories: get().categories.filter((c) => c.id !== id) });
      },

      addMessage: (message) =>
        set({ messages: [message, ...get().messages] }),
      markMessageReplied: (id, replyText) =>
        set({
          messages: get().messages.map((m) =>
            m.id === id
              ? {
                  ...m,
                  status: "Replied",
                  ...(replyText !== undefined ? { replyText } : {}),
                  repliedAt: new Date().toISOString(),
                }
              : m
          ),
        }),

      addReturn: (ret) => set({ returns: [ret, ...get().returns] }),
      updateReturnStatus: (id, status) =>
        set({
          returns: get().returns.map((r) =>
            r.id === id ? { ...r, status } : r
          ),
        }),

      updateSettings: (patch) =>
        set({ settings: { ...get().settings, ...patch } }),
}));
