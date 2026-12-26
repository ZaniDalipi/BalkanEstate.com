/** Takes the reader to the first field that is marked as not right, with its label and its reason in view. */
export function focusFirstMistake(form: HTMLElement | null): void {
  const field = form?.querySelector<HTMLElement>('[aria-invalid="true"]');
  field?.focus({ preventScroll: true });
  field?.scrollIntoView?.({ block: 'center' });
}
