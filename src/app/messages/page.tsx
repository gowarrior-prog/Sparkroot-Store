import React from "react";
import type { Metadata } from "next";
import { MessagesClient } from "@/components/MessagesClient";

export const metadata: Metadata = {
  title: "Messages | SparkRoot",
  description: "View your messages and replies from SparkRoot support.",
};

export default function MessagesPage() {
  return <MessagesClient />;
}
