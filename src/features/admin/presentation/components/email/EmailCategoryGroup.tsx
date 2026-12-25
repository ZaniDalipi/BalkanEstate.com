import React from 'react';
import type { EmailConfig } from '../../hooks/useEmailManager';
import { categoryColors } from './emailCategoryStyles';
import type { EmailRowActions } from './emailRowActions';
import EmailTemplateRow from './EmailTemplateRow';

/** One category's templates under a coloured heading. */
const EmailCategoryGroup: React.FC<{ category: string; categoryEmails: EmailConfig[]; actions: EmailRowActions }> = ({ category, categoryEmails, actions }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div
        className={`px-4 py-3 border-b ${
          categoryColors[category]?.bg || 'bg-gray-50'
        } ${categoryColors[category]?.border || 'border-gray-200'}`}
      >
        <h2 className={`font-semibold capitalize ${categoryColors[category]?.text || 'text-gray-700'}`}>
          {category} ({categoryEmails.length})
        </h2>
      </div>

      <div className="divide-y divide-gray-100">
        {categoryEmails.map((email) => (
          <EmailTemplateRow key={email.key} email={email} {...actions} />
        ))}
      </div>
    </div>
  );
};

export default EmailCategoryGroup;
