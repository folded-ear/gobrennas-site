import { isAuthenticated, isDeveloper } from "@/data-rsc/is-authenticated";
import { PantryItemAdmin } from "@/screens/pantry-item-admin";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Pantry Item Admin",
  description: "...",
};

export default async function PantryItemAdminView() {
  // Signed out, this acts as every other private page does.
  if ((await isAuthenticated()) && !(await isDeveloper())) notFound();
  return <PantryItemAdmin />;
}
