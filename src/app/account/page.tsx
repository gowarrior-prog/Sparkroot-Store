import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AccountClient } from "@/components/AccountClient";
import { getAuthenticatedUser } from "@/lib/authGuard";

async function AccountGuard() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "ADMIN") {
    redirect("/admin");
  }
  return <AccountClient />;
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg" />}>
      <AccountGuard />
    </Suspense>
  );
}
