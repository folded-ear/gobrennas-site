"use client";

import { Alert, AlertDialog, Button, Spinner } from "@heroui/react";
import { type ReactNode, useRef, useState } from "react";

type ConfirmDialogProps = {
  heading: string;
  /** What confirming does, said before it's done. */
  children: ReactNode;
  /** What my confirming button says. */
  confirmLabel: string;
  /** Names the action under way for assistive technology. */
  pendingLabel: string;
  /** What my confirming button says while the action is under way. */
  pendingText?: string;
  failureTitle: string;
  failureDescription: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  isDisabled?: boolean;
  onConfirm: () => Promise<void>;
};

/**
 * I ask before something that can't be undone. I close once it's done, and
 * stay open to say so and offer another try when it fails.
 */
export function ConfirmDialog({
  heading,
  children,
  confirmLabel,
  pendingLabel,
  pendingText = "Deleting…",
  failureTitle,
  failureDescription,
  isOpen,
  onOpenChange,
  isDisabled = false,
  onConfirm,
}: ConfirmDialogProps) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const confirming = useRef(false);

  async function confirm() {
    if (confirming.current || isDisabled) return;
    confirming.current = true;
    setPending(true);
    setFailed(false);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      setFailed(true);
    } finally {
      confirming.current = false;
      setPending(false);
    }
  }

  return (
    <AlertDialog.Backdrop
      isOpen={isOpen}
      isKeyboardDismissDisabled={pending}
      onOpenChange={(next) => {
        if (confirming.current) return;
        onOpenChange(next);
        setFailed(false);
      }}
    >
      <AlertDialog.Container size="sm">
        <AlertDialog.Dialog>
          {({ close }) => (
            <>
              <AlertDialog.Header>
                <AlertDialog.Heading>{heading}</AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>
                {children}
                {failed ? (
                  <Alert status="danger" role="alert" className="mt-md">
                    <Alert.Content>
                      <Alert.Title>{failureTitle}</Alert.Title>
                      <Alert.Description>
                        {failureDescription}
                      </Alert.Description>
                    </Alert.Content>
                  </Alert>
                ) : null}
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button
                  autoFocus
                  type="button"
                  variant="secondary"
                  isDisabled={pending}
                  onPress={close}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  isDisabled={pending || isDisabled}
                  isPending={pending}
                  onPress={() => {
                    void confirm();
                  }}
                >
                  {pending ? (
                    <>
                      <Spinner
                        size="sm"
                        color="current"
                        aria-label={pendingLabel}
                      />
                      {pendingText}
                    </>
                  ) : (
                    confirmLabel
                  )}
                </Button>
              </AlertDialog.Footer>
            </>
          )}
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
