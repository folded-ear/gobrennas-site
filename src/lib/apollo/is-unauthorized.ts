import { CombinedGraphQLErrors } from "@apollo/client";

/** How the API reports that there's no login, or it has expired. */
const UNAUTHORIZED_CLASSIFICATION = "UNAUTHORIZED";

/** I tell whether a query failed for want of a login. */
export function isUnauthorized(error: unknown): boolean {
  return (
    CombinedGraphQLErrors.is(error) &&
    error.errors.some(
      (it) => it.extensions?.classification === UNAUTHORIZED_CLASSIFICATION,
    )
  );
}
