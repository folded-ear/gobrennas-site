"use client";

import { LibrarySearchScope } from "@/__generated__/graphql";
import { RecipeCard } from "@/features/recipe-card";
import { useSuspenseQuery } from "@apollo/client/react";
import { Spinner } from "@heroui/react";
import { useTransition } from "react";
import useInfiniteScroll from "react-infinite-scroll-hook";
import { GetRecipeGridDocument } from "./__generated__/getRecipeGrid.generated";

interface RecipeGridProps {
  query: string;
  scope: LibrarySearchScope;
}

export function RecipeGrid({ query, scope }: RecipeGridProps) {
  const { data, error, fetchMore } = useSuspenseQuery(GetRecipeGridDocument, {
    variables: { query, scope },
  });
  const [loading, doLoadMore] = useTransition();

  const conn = data?.library?.recipes;
  const recipes = conn?.edges.map((it) => it.node) ?? [];
  const endCursor = conn?.pageInfo?.endCursor ?? "";
  const hasNextPage = !!conn?.pageInfo?.hasNextPage;

  const [infiniteRef] = useInfiniteScroll({
    loading,
    hasNextPage,
    onLoadMore: () =>
      doLoadMore(() => {
        fetchMore({
          variables: {
            after: endCursor,
          },
        });
      }),
    disabled: Boolean(error),
    // `rootMargin` is passed to `IntersectionObserver`.
    rootMargin: "0px 0px 500px 0px",
  });

  return (
    <div className="grid lg:grid-cols-3 md:grid-cols-2 sm:grid-cols-1 gap-lg">
      {recipes.map((recipe) => (
        <div key={recipe.id}>
          <RecipeCard recipe={recipe} />
        </div>
      ))}
      <div
        className="col-span-full flex justify-center gap-2 my-3"
        ref={hasNextPage ? infiniteRef : undefined}
      >
        {hasNextPage || loading ? (
          <>
            <Spinner />
            Loading more ...
          </>
        ) : (
          "fin."
        )}
      </div>
    </div>
  );
}
