import { ROLE_DEVELOPER, ROLE_USER } from "@/lib/roles";
import { render, screen } from "@/test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PantryItemAdminView from "./page";

const NOT_FOUND = "not found";
let roles: string[] = [];

vi.mock("@/data-rsc/is-authenticated", () => ({
  isAuthenticated: async () => roles.includes(ROLE_USER),
  isDeveloper: async () => roles.includes(ROLE_DEVELOPER),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error(NOT_FOUND);
  },
}));
vi.mock("@/screens/pantry-item-admin", () => ({
  PantryItemAdmin: () => <h1>Pantry Item Admin</h1>,
}));

beforeEach(() => {
  roles = [];
});

describe("the pantry item admin page", () => {
  it("is there for developers", async () => {
    roles = [ROLE_USER, ROLE_DEVELOPER];

    render(await PantryItemAdminView());

    expect(
      screen.getByRole("heading", { name: "Pantry Item Admin" }),
    ).toBeVisible();
  });

  it("isn't there for other users", async () => {
    roles = [ROLE_USER];

    await expect(PantryItemAdminView()).rejects.toThrow(NOT_FOUND);
  });

  it("leaves signing in to the rest of the app", async () => {
    render(await PantryItemAdminView());

    expect(
      screen.getByRole("heading", { name: "Pantry Item Admin" }),
    ).toBeVisible();
  });
});
