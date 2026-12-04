/**
 * What differs between the create and the edit form's markup: the element
 * ids (the edit form's carry an `edit-` prefix), the image alt-text keys, when
 * the image "change/remove" controls show, and the type buttons' pressed state.
 */
export interface ListingFormVariant {
  idPrefix: '' | 'edit-';
  altKey: 'createBusinessListingForm' | 'editBusinessListingForm';
  /** Create shows them once a file is picked; edit once there is any image. */
  imageControlsFor: 'file' | 'preview';
  /** Only the create form marks the chosen type button as pressed. */
  typeAriaPressed: boolean;
}

export const CREATE_VARIANT: ListingFormVariant = {
  idPrefix: '', altKey: 'createBusinessListingForm', imageControlsFor: 'file', typeAriaPressed: true,
};

export const EDIT_VARIANT: ListingFormVariant = {
  idPrefix: 'edit-', altKey: 'editBusinessListingForm', imageControlsFor: 'preview', typeAriaPressed: false,
};
