import { ROLE_DEVELOPER, ROLE_USER } from "@/lib/roles";
import { render, screen } from "@/test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PantryView from "./page";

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
vi.mock("@/screens/pantry", () => ({ Pantry: () => <h1>Pantry</h1> }));

beforeEach(() => {
  roles = [];
});

describe("the pantry page", () => {
  it("is there for developers", async () => {
    roles = [ROLE_USER, ROLE_DEVELOPER];

    render(await PantryView());

    expect(screen.getByRole("heading", { name: "Pantry" })).toBeVisible();
  });

  it("isn't there for other users", async () => {
    roles = [ROLE_USER];

    await expect(PantryView()).rejects.toThrow(NOT_FOUND);
  });

  it("leaves signing in to the rest of the app", async () => {
    render(await PantryView());

    expect(screen.getByRole("heading", { name: "Pantry" })).toBeVisible();
  });
});
