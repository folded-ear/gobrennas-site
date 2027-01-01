"use client";

import { FormTextField } from "@/components/form-text-field";
import {
  LabelEditor,
  type LabelSuggestions
} from "@/components/label-editor";
import { SectionHeader } from "@/components/section-header";
import { PhotoEditor } from "@/features/recipe-photo-editor";
import { usePhotoUpload } from "@/features/recipe-photo-editor/use-photo-upload";
import type { RecipeDraftWrites } from "@/lib/recipe-draft-writes";
import type {
  SavedPhoto,
  UploadPhoto
} from "@/lib/recipe-photo/types";
import {
  Alert,
  Button,
  Form,
  Spinner
} from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState
} from "react";
import {
  Controller,
  useForm,
  useWatch
} from "react-hook-form";
import { DeleteRecipeButton } from "./delete-recipe-button";
import {
  appendDirectionsText,
  appendIngredientLines
} from "./draft-writes";
import { RecipeFormError } from "./edit-recipe-draft";
import type { RecognizeIngredient } from "./ingredient-recognition";
import { IngredientRows } from "./ingredient-rows";
import { OwnedSections } from "./owned-sections";
import {
  type RecipeDraft,
  recipeDraftSchema
} from "./recipe-draft";
import { createRecognitionQueue } from "./recognition-queue";

/** What a screen may add to the form: controls, and content that writes. */
export type RecipeFormAdditions = {
  /** Shown in my header, before Save and Cancel. */
  headerActions?: ReactNode;
  /** I render what goes above my fields, given how to write to my draft. */
  aboveFields?: (writes: RecipeDraftWrites, isDisabled: boolean) => ReactNode;
};

type RecipeFormProps = RecipeFormAdditions & {
  heading: string;
  /** The saved recipe I edit, if any. */
  recipeId?: string;
  initialDraft: RecipeDraft;
  onSubmit: (draft: RecipeDraft) => Promise<void>;
  onSaveCopy?: (draft: RecipeDraft) => Promise<void>;
  saveLabel?: string;
  onCancel: () => void;
  onDelete?: () => Promise<void>;
  recognizeIngredient: RecognizeIngredient;
  labelSuggestions?: LabelSuggestions;
  uploadPhoto?: UploadPhoto;
  existingPhoto?: SavedPhoto;
};

export function RecipeForm({
  heading,
  recipeId,
  initialDraft,
  onSubmit,
  onSaveCopy,
  saveLabel = "Save recipe",
  onCancel,
  onDelete,
  recognizeIngredient,
  labelSuggestions,
  uploadPhoto,
  existingPhoto,
  headerActions,
  aboveFields,
}: RecipeFormProps) {
  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { isSubmitting, isSubmitted, submitCount },
  } = useForm<RecipeDraft>({
    defaultValues: initialDraft,
    resolver: zodResolver(recipeDraftSchema, undefined, { raw: true }),
    mode: "onSubmit",
    reValidateMode: "onChange",
    // error focus is done in an effect; it races with disable-while-submitting
    // (BFS-150)
    shouldFocusError: false,
  });
  const formRef = useRef<HTMLFormElement>(null);
  // Fields are disabled while submitting, so focus waits until they're not.
  // BFS-150 will make this unnecessary.
  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus();
  }, [submitCount]);
  const title = useWatch({ control, name: "title" });
  const [recognitionQueue] = useState(createRecognitionQueue);
  const [hasSaveFailure, setHasSaveFailure] = useState(false);
  const [saveErrorMessage, setSaveErrorMessage] = useState<string>();
  const isSubmittingRef = useRef(false);
  const photoUpload = usePhotoUpload(uploadPhoto, existingPhoto);
  const [arrived, setArrived] = useState<ReadonlyMap<string, { raw: string }>>(
    new Map(),
  );

  function clearSaveFailure(): void {
    setHasSaveFailure(false);
  }

  // Written as typing writes: dirty, and rechecked once a save was tried.
  const written = { shouldDirty: true, shouldValidate: isSubmitted };
  const writes: RecipeDraftWrites = {
    setTitle(text) {
      setValue("title", text, written);
      clearSaveFailure();
    },
    appendIngredients(lines) {
      const next = appendIngredientLines(getValues("ingredients"), lines);
      setValue("ingredients", next.rows, written);
      setArrived(new Map(next.arrived.map((it) => [it.clientId, it])));
      clearSaveFailure();
    },
    appendDirections(text) {
      setValue(
        "directions",
        appendDirectionsText(getValues("directions"), text),
        written,
      );
      clearSaveFailure();
    },
  };

  async function submitRecipe(
    draft: RecipeDraft,
    save: RecipeFormProps["onSubmit"],
  ): Promise<void> {
    clearSaveFailure();
    try {
      const photo = photoUpload.savedPhoto();
      await save(photo ? { ...draft, photo } : draft);
    } catch (error) {
      setSaveErrorMessage(
        error instanceof RecipeFormError ? error.message : undefined,
      );
      setHasSaveFailure(true);
      if (!(error instanceof RecipeFormError))
        photoUpload.invalidateAfterSaveFailure();
    }
  }

  async function handleFormSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (isSubmittingRef.current || !photoUpload.canSave()) {
      return;
    }
    // Acquire before async validation, so two submissions cannot race.
    isSubmittingRef.current = true;
    try {
      const submitter = (event.nativeEvent as SubmitEvent).submitter;
      const save =
        submitter instanceof HTMLButtonElement && submitter.value === "copy"
          ? (onSaveCopy ?? onSubmit)
          : onSubmit;
      await handleSubmit((draft) => submitRecipe(draft, save))(event);
    } finally {
      isSubmittingRef.current = false;
    }
  }

  return (
    <Form
      ref={formRef}
      aria-busy={isSubmitting}
      aria-label="Recipe details"
      className="flex w-full flex-col gap-0"
      onSubmit={handleFormSubmit}
      validationBehavior="aria"
    >
      <SectionHeader title={heading}>
        <div className="flex flex-wrap justify-end gap-sm">
          {headerActions}
          <Button
            isDisabled={
              isSubmitting ||
              title.trim().length === 0 ||
              !photoUpload.canSave()
            }
            isPending={isSubmitting}
            type="submit"
            variant="primary"
          >
            {isSubmitting ? (
              <>
                <Spinner aria-label="Saving recipe" color="current" size="sm" />
                Saving…
              </>
            ) : (
              saveLabel
            )}
          </Button>
          {onSaveCopy ? (
            <Button
              type="submit"
              name="intent"
              value="copy"
              variant="secondary"
              isDisabled={
                isSubmitting || !title.trim() || !photoUpload.canSave()
              }
            >
              Save as copy
            </Button>
          ) : null}
          <Button
            isDisabled={isSubmitting}
            onPress={onCancel}
            type="button"
            variant="secondary"
          >
            Cancel
          </Button>
        </div>
      </SectionHeader>
      <div className="@container flex w-full max-w-5xl flex-col gap-md p-md">
        {hasSaveFailure ? (
          <Alert role="alert" status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>Couldn’t save recipe</Alert.Title>
              <Alert.Description>
                {saveErrorMessage ??
                  "Your recipe is still here. Try saving again."}
              </Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}

        {aboveFields?.(writes, isSubmitting)}

        <FormTextField
          control={control}
          name="title"
          label="Title"
          isRequired
          onValueChange={clearSaveFailure}
        />
        <div className="grid items-start gap-md @3xl:grid-cols-2">
          <div className="@container flex min-w-0 flex-col gap-md">
            {uploadPhoto ? (
              <PhotoEditor
                photo={photoUpload}
                isDisabled={isSubmitting}
                onEdit={clearSaveFailure}
              />
            ) : null}

            <Controller
              control={control}
              name="labels"
              render={({ field }) => (
                <LabelEditor
                  label="Recipe labels"
                  value={field.value}
                  onChange={field.onChange}
                  onEdit={clearSaveFailure}
                  isDisabled={isSubmitting}
                  suggestions={labelSuggestions}
                />
              )}
            />
            <Controller
              control={control}
              name="ingredients"
              render={({ field }) => (
                <IngredientRows
                  rows={field.value}
                  arrived={arrived}
                  queue={recognitionQueue}
                  recognize={recognizeIngredient}
                  onChange={(rows, source) => {
                    field.onChange(
                      typeof rows === "function"
                        ? rows(getValues("ingredients"))
                        : rows,
                    );
                    if (source !== "recognition") clearSaveFailure();
                  }}
                  isDisabled={isSubmitting}
                />
              )}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-md">
            <FormTextField
              control={control}
              name="sourceUrl"
              label="Source URL"
              type="url"
              autoComplete="url"
              onValueChange={clearSaveFailure}
            />
            <FormTextField
              control={control}
              name="yieldServings"
              label="Yield"
              type="number"
              min={1}
              step={1}
              onValueChange={clearSaveFailure}
            />
            <FormTextField
              control={control}
              name="totalTimeText"
              label="Total cook time"
              description="For example: 80 min or 1 hr 20 min."
              onValueChange={clearSaveFailure}
            />
            <FormTextField
              control={control}
              name="caloriesPerServing"
              label="Calories per serving"
              type="number"
              min={0}
              step={1}
              onValueChange={clearSaveFailure}
            />
            <FormTextField
              control={control}
              name="directions"
              label="Directions"
              multiline
              rows={4}
              onValueChange={clearSaveFailure}
            />
          </div>
        </div>

        <OwnedSections
          recipeId={recipeId}
          control={control}
          getValues={getValues}
          recognize={recognizeIngredient}
          queue={recognitionQueue}
          isDisabled={isSubmitting}
          onEdit={clearSaveFailure}
        />
        {onDelete ? (
          <div className="border-t border-separator pt-md">
            <DeleteRecipeButton
              name={initialDraft.title}
              isDisabled={isSubmitting}
              onDelete={onDelete}
            />
          </div>
        ) : null}
      </div>
    </Form>
  );
}
