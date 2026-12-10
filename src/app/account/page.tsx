import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AccountClient } from "@/components/AccountClient";
import { getAuthenticatedUser, toPublicSessionUser } from "@/lib/authGuard";
import { prisma } from "@/lib/prisma";
import type { SavedAddress } from "@/app/api/auth/addresses/route";

function parseAddresses(raw: unknown): SavedAddress[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is SavedAddress =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as SavedAddress).id === "string" &&
      typeof (item as SavedAddress).label === "string" &&
      typeof (item as SavedAddress).line === "string" &&
      typeof (item as SavedAddress).phone === "string"
  );
}

async function AccountGuard() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { addresses: true },
  });

  return (
    <AccountClient
      initialUser={toPublicSessionUser(user)}
      initialAddresses={parseAddresses(dbUser?.addresses)}
    />
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg" />}>
      <AccountGuard />
    </Suspense>
  );
}
