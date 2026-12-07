import React, { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SetupClient } from "@/components/SetupClient";

async function SetupGuard() {
  await connection();
  const adminCount = await prisma.user.count({
    where: { role: "ADMIN" },
  });

  if (adminCount > 0) {
    redirect("/login");
  }

  return <SetupClient />;
}

export default function SetupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg" />}>
      <SetupGuard />
    </Suspense>
  );
}
