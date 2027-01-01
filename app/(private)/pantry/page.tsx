import { isAuthenticated, isDeveloper } from "@/data-rsc/is-authenticated";
import { Pantry } from "@/screens/pantry";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Pantry Management",
  description: "...",
};

export default async function PantryView() {
  // Signed out, this acts as every other private page does.
  if ((await isAuthenticated()) && !(await isDeveloper())) notFound();
  return <Pantry />;
}
