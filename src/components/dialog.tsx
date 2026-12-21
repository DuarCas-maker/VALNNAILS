"use client";
import { useContext, useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { NoticeContext } from "./notice-context";
export function Dialog({
  title,
  onClose,
  children,
  wide = false,
  preventClose = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
  preventClose?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId(),
    notice = useContext(NoticeContext);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(event) => {
        if (preventClose) event.preventDefault();
      }}
      aria-labelledby={id}
      className={"modal" + (wide ? " modal-wide" : "")}
    >
      <div className="modal-heading">
        <h2 id={id}>{title}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label="Cerrar ventana"
          disabled={preventClose}
          onClick={() => ref.current?.close()}
        >
          <X size={20} />
        </button>
      </div>
      {notice?.kind === "error" && (
        <p className="error-message modal-error" role="alert">
          {notice.message}
        </p>
      )}
      {children}
    </dialog>
  );
}
