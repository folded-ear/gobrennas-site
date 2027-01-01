import { preparePhoto } from "@/lib/recipe-photo/prepare-photo";
import {
  PhotoUploadError,
  validatePhoto,
  type PhotoFocus,
  type SavedPhoto,
  type UploadPhoto,
} from "@/lib/recipe-photo/types";
import { useEffect, useRef, useState } from "react";

type UploadState =
  | { status: "empty" }
  | { status: "saved" }
  | { status: "removed" }
  | { status: "uploading"; progress?: number }
  | { status: "ready"; filename: string }
  | { status: "error"; message: string };

/** What discarding would undo, which depends on the photo's state. */
type Discardable = "photo" | "replacement" | "removal";

export function usePhotoUpload(
  upload: UploadPhoto | undefined,
  existingPhoto?: SavedPhoto,
) {
  const initialFocus: PhotoFocus =
    existingPhoto?.focus?.length === 2
      ? [existingPhoto.focus[0], existingPhoto.focus[1]]
      : [0.5, 0.5];
  const [state, setState] = useState<UploadState>({
    status: existingPhoto ? "saved" : "empty",
  });
  const [isPreparing, setIsPreparing] = useState(false);
  const preparing = useRef<AbortController | undefined>(undefined);
  const [selectionError, setSelectionError] = useState<string>();
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(
    existingPhoto?.url,
  );
  const [focus, setFocus] = useState<PhotoFocus>(initialFocus);
  const file = useRef<File | undefined>(undefined);
  const active = useRef<AbortController | undefined>(undefined);
  const currentState = useRef(state);
  const preview = useRef<string | undefined>(undefined);

  function update(next: UploadState) {
    currentState.current = next;
    setState(next);
  }

  function changePreview(url: string | undefined) {
    if (preview.current) URL.revokeObjectURL(preview.current);
    preview.current = url;
    setPreviewUrl(url);
  }

  useEffect(
    () => () => {
      preparing.current?.abort();
      preparing.current = undefined;
      active.current?.abort();
      if (preview.current) URL.revokeObjectURL(preview.current);
    },
    [],
  );

  async function start(selected: File) {
    if (!upload) return;
    setSelectionError(undefined);
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    update({ status: "uploading" });
    try {
      const filename = await upload(selected, {
        signal: controller.signal,
        onProgress: (progress) => {
          if (!controller.signal.aborted)
            update({ status: "uploading", progress });
        },
      });
      if (!controller.signal.aborted) update({ status: "ready", filename });
    } catch (error) {
      if (!controller.signal.aborted)
        update({
          status: "error",
          message:
            error instanceof PhotoUploadError
              ? error.message
              : "Photo upload failed. Please retry.",
        });
    }
  }

  function cancelPreparation() {
    preparing.current?.abort();
    preparing.current = undefined;
    setIsPreparing(false);
  }

  async function select(selected: File) {
    cancelPreparation();
    const controller = new AbortController();
    try {
      validatePhoto(selected);
      preparing.current = controller;
      setIsPreparing(true);
      setSelectionError(undefined);
      const prepared = await preparePhoto(selected, controller.signal);
      if (controller.signal.aborted) return;
      const nextPreview = URL.createObjectURL(prepared);
      // Commit the replacement only after decoding and resizing succeed.
      file.current = prepared;
      setFocus([0.5, 0.5]);
      changePreview(nextPreview);
      void start(prepared);
    } catch (error) {
      if (!controller.signal.aborted)
        setSelectionError(
          error instanceof PhotoUploadError
            ? error.message
            : "This photo couldn’t be prepared. Choose another photo.",
        );
    } finally {
      if (preparing.current === controller) {
        preparing.current = undefined;
        setIsPreparing(false);
      }
    }
  }

  function reset(next: UploadState, previewUrl: string | undefined) {
    cancelPreparation();
    setSelectionError(undefined);
    active.current?.abort();
    file.current = undefined;
    changePreview(undefined);
    setPreviewUrl(previewUrl);
    setFocus(initialFocus);
    update(next);
  }

  function currentDiscardable(): Discardable | undefined {
    if (!existingPhoto)
      return state.status === "empty" && !isPreparing ? undefined : "photo";
    if (isPreparing) return "replacement";
    if (state.status === "saved") return "photo";
    if (state.status === "removed") return "removal";
    return "replacement";
  }
  const discardable = currentDiscardable();

  function discard() {
    if (!existingPhoto) reset({ status: "empty" }, undefined);
    else if (discardable === "photo") reset({ status: "removed" }, undefined);
    else reset({ status: "saved" }, existingPhoto.url);
  }

  return {
    state,
    isPreparing,
    selectionError,
    previewUrl,
    focus,
    setFocus,
    select,
    discardable,
    discard,
    retry: () => {
      cancelPreparation();
      if (file.current) void start(file.current);
    },
    canSave: () =>
      !preparing.current &&
      ["empty", "saved", "removed", "ready"].includes(
        currentState.current.status,
      ),
    savedPhoto: () =>
      currentState.current.status === "removed"
        ? ("removed" as const)
        : currentState.current.status === "ready"
          ? { filename: currentState.current.filename, focus }
          : currentState.current.status === "saved" &&
              (focus[0] !== initialFocus[0] || focus[1] !== initialFocus[1])
            ? { focus }
            : undefined,
    invalidateAfterSaveFailure: () => {
      if (file.current && currentState.current.status === "ready") {
        // The API may have consumed the scratch file before the save failed.
        update({
          status: "error",
          message:
            "Please retry the photo upload before saving again. Your photo and focus are still here.",
        });
      }
    },
  };
}
