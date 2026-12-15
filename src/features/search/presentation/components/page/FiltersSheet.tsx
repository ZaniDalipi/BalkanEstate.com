import React from 'react';
import SearchMobileFilters from '../SearchMobileFilters';

/**
 * The full-screen filter sheet on phones and tablets. z-[1100]: above the
 * sidebar rail (50) and the floating header (1001); below the menu drawer
 * (1300) and dialogs (5000+). A tap outside the sheet closes it.
 */
const FiltersSheet: React.FC<React.ComponentProps<typeof SearchMobileFilters>> = (props) => (
  <div className="fixed inset-0 z-[1100] flex flex-col">
    <div className="absolute inset-0 bg-black/50" onClick={props.onClose}></div>
    <div className="relative w-full h-full" onClick={(e) => { e.stopPropagation(); props.onClose(); }}>
      <div className="absolute inset-0 bg-white" onClick={e => e.stopPropagation()}>
        <SearchMobileFilters {...props} />
      </div>
    </div>
  </div>
);

export default FiltersSheet;
