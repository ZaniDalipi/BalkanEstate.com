import type * as React from 'react';

export interface SwitchOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

export type SwitchSize = 'sm' | 'md' | 'lg';
export type SwitchVariant = 'orb' | 'pill';
