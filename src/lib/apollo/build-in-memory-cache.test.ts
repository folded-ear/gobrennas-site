import { PlanItemStatus } from "@/__generated__/graphql";
import { publishView } from "@/features/page-engine/overlay";
import { buildView } from "@/features/page-engine/view";
import { PlanPickerPlanFragmentDoc } from "@/features/plan-picker/__generated__/planPickerPlan.generated";
import { PlanItemStatusFragmentDoc } from "@/features/plan-status/__generated__/planItemStatus.generated";
import { RecipesDocument } from "@/screens/__generated__/recipes.generated";
import { gql, type TypedDocumentNode } from "@apollo/client";
import { describe, expect, it } from "vitest";
import { buildInMemoryCache } from "./build-in-memory-cache";

const PLAN_ID = "7";

// mutateTree as the legacy client selects it. The field is typed PlanItem!,
// so the server names the parent a PlanItem even when it is a plan.
const MUTATE_TREE = gql`
  mutation mutatePlanTree($spec: MutatePlanTree!) {
    planner {
      mutateTree(spec: $spec) {
        id
        name
        children {
          id
          name
        }
      }
    }
  }
`;

const USES: TypedDocumentNode<unknown> = gql`
  query uses($ingredientId: ID!) {
    library {
      recipes(ingredients: [$ingredientId], scope: EVERYONE) {
        edges {
          cursor
          node {
            id
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`;

const PANTRY_PAGE: TypedDocumentNode<unknown> = gql`
  query pantryPage($after: Cursor) {
    pantry {
      pantryItems(search: { after: $after }) {
        edges {
          node {
            id
          }
        }
      }
    }
  }
`;

function seededWithPlan() {
  const cache = buildInMemoryCache();
  cache.writeQuery({
    query: RecipesDocument,
    data: {
      planner: {
        __typename: "PlannerQuery",
        plans: [
          {
            __typename: "Plan",
            id: PLAN_ID,
            mine: true,
            name: "Thanksgiving",
            color: "#F57F17",
            grants: [],
          },
        ],
      },
    },
  });
  return cache;
}

describe("buildInMemoryCache", () => {
  it("reads a plan as a plan", () => {
    const cache = seededWithPlan();

    expect(
      cache.readFragment({
        fragment: PlanPickerPlanFragmentDoc,
        id: `PlanItem:${PLAN_ID}`,
      }),
    ).toEqual({
      __typename: "Plan",
      id: PLAN_ID,
      name: "Thanksgiving",
      color: "#F57F17",
      mine: true,
    });
  });

  // Plans and items share a key, so a response that names a plan a
  // PlanItem retypes it, and fragments on Plan read it as empty. This is
  // why doMutateTree.gql never selects a parent.
  it("retypes a plan when a response names it a PlanItem", () => {
    const cache = seededWithPlan();

    // How Apollo writes a mutation's result (QueryManager.markMutationResult).
    cache.write({
      dataId: "ROOT_MUTATION",
      query: MUTATE_TREE,
      variables: { spec: { ids: ["6"], parentId: PLAN_ID, afterId: null } },
      result: {
        planner: {
          __typename: "PlannerMutation",
          mutateTree: {
            __typename: "PlanItem",
            id: PLAN_ID,
            name: "Thanksgiving",
            children: [
              { __typename: "PlanItem", id: "6", name: "Breakfast" },
              { __typename: "PlanItem", id: "1", name: "Thanksgiving dinner" },
            ],
          },
        },
      },
    });

    expect(
      cache.readFragment({
        fragment: PlanPickerPlanFragmentDoc,
        id: `PlanItem:${PLAN_ID}`,
      }),
    ).toEqual({ __typename: "PlanItem" });
  });

  it("keeps one answer per plan of what changed since a cutoff", () => {
    const cache = seededWithPlan();
    const updatedSince = (cutoff: number) =>
      cache.writeQuery({
        query: UPDATED_SINCE,
        variables: { planId: PLAN_ID, cutoff },
        data: {
          planner: {
            __typename: "PlannerQuery",
            updatedSince: [{ __typename: "Plan", id: PLAN_ID }],
          },
        },
      });

    updatedSince(1000);
    updatedSince(2000);

    const { planner } = cache.extract().ROOT_QUERY as {
      planner: Record<string, unknown>;
    };
    expect(
      Object.keys(planner).filter((it) => it.startsWith("updatedSince")),
    ).toHaveLength(1);
  });
});

const UPDATED_SINCE = gql`
  query UpdatedSince($planId: ID!, $cutoff: Long!) {
    planner {
      updatedSince(planId: $planId, cutoff: $cutoff) {
        id
      }
    }
  }
`;

// A plan holding a recipe, holding an ingredient, as the planner reads them.
const PIE_TREE = gql`
  query PieTree {
    planner {
      plan(id: "7") {
        id
        name
        children {
          id
          name
          status
          parent {
            id
          }
          children {
            id
            name
            status
            parent {
              id
            }
          }
        }
      }
    }
  }
`;

function seededWithPie() {
  const cache = buildInMemoryCache();
  cache.writeQuery({
    query: PIE_TREE,
    data: {
      planner: {
        __typename: "PlannerQuery",
        plan: {
          __typename: "Plan",
          id: PLAN_ID,
          name: "Thanksgiving",
          children: [
            {
              __typename: "PlanItem",
              id: "1",
              name: "Pumpkin pie",
              status: "NEEDED",
              parent: { __typename: "Plan", id: PLAN_ID },
              children: [
                {
                  __typename: "PlanItem",
                  id: "2",
                  name: "Pumpkin",
                  status: "NEEDED",
                  parent: { __typename: "PlanItem", id: "1" },
                },
              ],
            },
          ],
        },
      },
    },
  });
  return cache;
}

function readStatus(cache: ReturnType<typeof buildInMemoryCache>, id: string) {
  return cache.readFragment({
    fragment: PlanItemStatusFragmentDoc,
    id: `PlanItem:${id}`,
  });
}

describe("plan item status state", () => {
  it("reads an item nobody has touched as settled", () => {
    const cache = seededWithPie();

    expect(readStatus(cache, "2")).toMatchObject({
      pendingStatus: null,
      inert: false,
    });
  });

  it("makes an item inert while an ancestor's status is pending", () => {
    const cache = seededWithPie();

    publishView(
      cache,
      buildView([
        {
          key: "k1",
          seq: 1,
          phase: "held",
          kept: "kept",
          change: {
            kind: "status",
            id: "1",
            planId: PLAN_ID,
            name: "Pumpkin pie",
            status: PlanItemStatus.DELETED,
          },
        },
      ]),
    );

    expect(readStatus(cache, "2")?.inert).toBe(true);
    // the item itself stays live, so its change can be cancelled
    expect(readStatus(cache, "1")).toMatchObject({
      pendingStatus: "DELETED",
      inert: false,
    });
  });
});

describe("photo jobs", () => {
  const JOB_LIST = gql`
    query jobList {
      textract {
        listJobs {
          id
          status
        }
      }
    }
  `;
  const ONE_JOB = gql`
    query oneJob($id: ID!) {
      textract {
        jobById(id: $id) {
          id
          lines {
            text
          }
        }
      }
    }
  `;
  const RAVIOLI = { __typename: "TextractJob", id: "8777749749830" };

  it("keeps the job list when a single job is read after it", () => {
    const cache = buildInMemoryCache();
    const list = {
      textract: {
        __typename: "TextractQuery",
        listJobs: [{ ...RAVIOLI, status: "READY" }],
      },
    };
    cache.writeQuery({ query: JOB_LIST, data: list });

    cache.writeQuery({
      query: ONE_JOB,
      variables: { id: RAVIOLI.id },
      data: {
        textract: {
          __typename: "TextractQuery",
          jobById: {
            ...RAVIOLI,
            lines: [{ __typename: "TextractLine", text: "1 cup RICOTTA" }],
          },
        },
      },
    });

    expect(cache.readQuery({ query: JOB_LIST })).toEqual(list);
  });
});

describe("search results", () => {
  it("keeps each ingredient's recipes apart", () => {
    const cache = buildInMemoryCache();
    const usesOf = (ingredientId: string) => ({
      query: USES,
      variables: { ingredientId },
    });
    const result = (recipeId: string) => ({
      library: {
        __typename: "LibraryQuery",
        recipes: {
          __typename: "RecipeConnection",
          edges: [
            {
              __typename: "RecipeConnectionEdge",
              cursor: "b2Zmc2V0LTA=",
              node: { __typename: "Recipe", id: recipeId },
            },
          ],
          pageInfo: {
            __typename: "PageInfo",
            hasNextPage: false,
            endCursor: "b2Zmc2V0LTA=",
          },
        },
      },
    });

    cache.writeQuery({ ...usesOf("1"), data: result("70") });
    cache.writeQuery({ ...usesOf("2"), data: result("80") });

    expect(cache.readQuery(usesOf("1"))).toEqual(result("70"));
    expect(cache.readQuery(usesOf("2"))).toEqual(result("80"));
  });

  it("keeps a page of pantry items when another arrives", () => {
    const cache = buildInMemoryCache();
    const pageAfter = (after: string | null) => ({
      query: PANTRY_PAGE,
      variables: { after },
    });
    const result = (id: string) => ({
      pantry: {
        __typename: "PantryQuery",
        pantryItems: {
          __typename: "PantryItemConnection",
          edges: [
            {
              __typename: "PantryItemConnectionEdge",
              node: { __typename: "PantryItem", id },
            },
          ],
        },
      },
    });

    cache.writeQuery({ ...pageAfter(null), data: result("1") });
    cache.writeQuery({ ...pageAfter("b2Zmc2V0LTA="), data: result("2") });

    expect(cache.readQuery(pageAfter(null))).toEqual(result("1"));
  });
});
