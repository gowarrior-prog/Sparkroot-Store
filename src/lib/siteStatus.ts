import { prisma } from "@/lib/prisma";

const CACHE_TTL_MS = 2000;

const globalForSiteStatus = globalThis as unknown as {
  __sparkSiteBlank?: { value: boolean; expiresAt: number };
};

export function setSiteBlankCache(value: boolean) {
  globalForSiteStatus.__sparkSiteBlank = {
    value,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
}

export async function getSiteBlankStatus(): Promise<boolean> {
  const cached = globalForSiteStatus.__sparkSiteBlank;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  try {
    const row = await prisma.storeSettings.findUnique({
      where: { id: "default" },
      select: { siteBlank: true },
    });
    const value = Boolean(row?.siteBlank);
    setSiteBlankCache(value);
    return value;
  } catch {
    return cached?.value ?? false;
  }
}
