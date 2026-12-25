import React from 'react';
import { NavPicture, type NavPictureName } from '@/src/shared/illustrations';

/**
 * A 3D nav illustration from public/images/nav. Drawn larger than the 20px
 * icon box so its detail survives, without shifting the label. Hovering a
 * row magnifies it Dock-style — see `.sidebar-dock` in src/index.css.
 */
export const NavImage: React.FC<{ name: NavPictureName }> = ({ name }) => (
  <NavPicture name={name} className="nav-dock-icon w-7 h-7 max-w-none -m-1" />
);
