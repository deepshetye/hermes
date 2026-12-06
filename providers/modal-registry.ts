import type { ReactNode } from "react";

/**
 * Modal registry — mirrors the renderer's `componentRegistry` (`registry.ts`):
 * an `id` selects a definition, `validate(params)` is the same omit-on-bad-data
 * middleware, and each modal is a component that receives its params.
 *
 * Open one with `useModal().open(id, params)` (or the `modalController`
 * singleton from non-React code, e.g. a CTA handler).
 */

export type ModalOptions = {
  /** Tap-outside and drag-down dismiss the modal. Default true. */
  dismissable?: boolean;
  /** Close every currently-open modal before opening this one. Default false. */
  closePrevious?: boolean;
  onBeforeOpen?: () => void;
  onAfterOpen?: () => void;
  onBeforeClose?: () => void;
  onAfterClose?: () => void;
};

/** What every registered modal component receives. */
export type ModalRenderProps<P = any> = {
  params: P;
  /** Dismiss this modal (runs the exit animation). */
  close: () => void;
};

export type ModalDefinition<P = any> = {
  component: (props: ModalRenderProps<P>) => ReactNode;
  /** Return false → the open is ignored (dev warning), same as the renderer. */
  validate?: (params: P) => boolean;
  /** Per-modal defaults; call-site `options` override these. */
  options?: ModalOptions;
};

export type ModalRegistry = Record<string, ModalDefinition<any>>;

import { FilterModal } from "@/components/modals/filter-modal";
import { RequirementModal } from "@/components/modals/requirement-modal";

/** id → definition. Register modals here as they are built. */
export const modalRegistry: ModalRegistry = {
  filter: { component: FilterModal, validate: (p) => p?.selected instanceof Set },
  requirement: { component: RequirementModal, validate: (p) => typeof p?.title === "string" },
};
