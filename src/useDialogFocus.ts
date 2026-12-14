import { useEffect, type RefObject } from "react";

const focusable = "button,input,select,textarea,summary";

// Modal accessibility: initial focus, Tab trapping, Escape to close, scroll lock
// and focus restoration to the element that opened the dialog.
export function useDialogFocus(
  dialog: RefObject<HTMLElement | null>,
  onClose: () => void,
) {
  useEffect(() => {
    const modal = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    modal?.querySelector<HTMLInputElement>("input")?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !modal) return;
      const fields = Array.from(
        modal.querySelectorAll<HTMLElement>(focusable),
      ).filter(
        (el) => !el.hasAttribute("disabled") && el.getClientRects().length > 0,
      );
      const first = fields[0],
        last = fields[fields.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
    // onClose is excluded on purpose: re-running would steal focus on each render.
  }, [dialog]);
}
