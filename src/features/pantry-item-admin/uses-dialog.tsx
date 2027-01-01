import { PersonAvatar } from "@/components/person-avatar";
import { useQuery } from "@apollo/client/react";
import { Alert, Button, Modal, Spinner } from "@heroui/react";
import { PantryItemUsesDocument } from "./__generated__/pantryItemUses.generated";

const MAX_RECIPES = 20;

/** A pantry item, as far as a dialog about it goes. */
export type Subject = { id: string; name: string; useCount: number };

type UsesDialogProps = {
  item: Subject;
  onClose: () => void;
};

/** I list the recipes using a pantry item, whoever's they are. */
export function UsesDialog({ item, onClose }: UsesDialogProps) {
  return (
    <Modal.Backdrop isOpen onOpenChange={onClose}>
      <Modal.Container size="md">
        <Modal.Dialog>
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Uses of “{item.name}”</Modal.Heading>
          </Modal.Header>
          <Modal.Body>
            <Uses item={item} />
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function Uses({ item }: { item: Subject }) {
  const { data, error, refetch } = useQuery(PantryItemUsesDocument, {
    variables: { id: item.id, first: MAX_RECIPES },
    fetchPolicy: "cache-and-network",
  });
  if (error)
    return (
      <Alert status="danger" role="alert">
        <Alert.Content>
          <Alert.Title>Couldn’t load the uses</Alert.Title>
        </Alert.Content>
        <Button
          size="sm"
          variant="secondary"
          onPress={() => {
            void refetch().catch(() => {
              /* The query shows the error. */
            });
          }}
        >
          Retry
        </Button>
      </Alert>
    );
  if (!data) return <Spinner aria-label="Loading uses" />;

  const recipes = data.library.recipes.edges.map((edge) => edge.node);
  const listed = recipes.reduce((sum, it) => sum + it.ingredients.length, 0);
  const more = item.useCount - listed;
  return (
    <ul className="space-y-xxs text-sm leading-tight">
      {recipes.map((recipe) => (
        <li
          key={recipe.id}
          className="grid grid-cols-[auto_1fr_1fr] items-center gap-sm"
        >
          <PersonAvatar {...recipe.owner} size="sm" />
          <span className="font-bold">{recipe.name}</span>
          <ul className="text-muted">
            {recipe.ingredients.map((use, i) => (
              <li key={i}>{use.raw}</li>
            ))}
          </ul>
        </li>
      ))}
      {more > 0 && <li>{more} more</li>}
    </ul>
  );
}
