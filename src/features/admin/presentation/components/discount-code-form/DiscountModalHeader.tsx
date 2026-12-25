import React from 'react';
import { XMarkIcon } from '@/src/shared/icons';

/** A discount window's title bar with its close button. */
const DiscountModalHeader: React.FC<{ title: string; onClose: () => void; className: string }> = ({ title, onClose, className }) => (
  <div className={className}>
    <h3 className="text-xl font-bold">{title}</h3>
    <button onClick={onClose}>
      <XMarkIcon className="w-6 h-6 text-gray-500 hover:text-gray-700" />
    </button>
  </div>
);

export default DiscountModalHeader;
