import { NavBackIcon, NavForwardIcon } from "@/components/icons";
import { Button, Spinner } from "@heroui/react";

type PagingProps = {
  /** How many rows came before this page. */
  offset: number;
  count: number;
  hasNextPage: boolean;
  isLoading: boolean;
  onPrevious: () => void;
  onNext: () => void;
};

/** I say which rows are shown, and move between pages. */
export function Paging({
  offset,
  count,
  hasNextPage,
  isLoading,
  onPrevious,
  onNext,
}: PagingProps) {
  const last = offset + count;
  return (
    <div className="flex items-center gap-sm text-sm">
      {isLoading ? (
        <Spinner size="sm" aria-label="Loading pantry items" />
      ) : (
        count > 0 && (
          <span>
            {offset + 1} – {last} of {hasNextPage ? "many" : last}
          </span>
        )
      )}
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label="Previous page"
        isDisabled={isLoading || offset === 0}
        onPress={onPrevious}
      >
        <NavBackIcon size="small" aria-hidden />
      </Button>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label="Next page"
        isDisabled={isLoading || !hasNextPage}
        onPress={onNext}
      >
        <NavForwardIcon size="small" aria-hidden />
      </Button>
    </div>
  );
}
