import React from 'react';
import { XMarkIcon, PlusIcon } from '@/src/shared/icons';
import type { EditListField } from '../../../domain/agentProfile';
import { inputCls } from './editInputClass';

/** Helper – tag input row (specializations / languages / service areas) */
export const TagInputRow = ({
    field,
    tags,
    placeholder,
    colorScheme,
    onAddArrayItem,
    onRemoveArrayItem,
}: {
    field: EditListField;
    tags: string[];
    placeholder: string;
    colorScheme: { bg: string; text: string; hover: string };
    onAddArrayItem: (field: EditListField, value: string) => void;
    onRemoveArrayItem: (field: EditListField, index: number) => void;
}) => {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const val = (e.currentTarget as HTMLInputElement).value.trim();
            if (val) {
                onAddArrayItem(field, val);
                (e.currentTarget as HTMLInputElement).value = '';
            }
        }
    };

    const handleAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
        const input = e.currentTarget
            .previousElementSibling as HTMLInputElement;
        const val = input.value.trim();
        if (val) {
            onAddArrayItem(field, val);
            input.value = '';
        }
    };

    return (
        <div>
            <div className="flex flex-wrap gap-2 mb-2">
                {tags.map((tag, i) => (
                    <span
                        key={i}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm ${colorScheme.bg} ${colorScheme.text}`}
                    >
                        {tag}
                        <button
                            type="button"
                            onClick={() => onRemoveArrayItem(field, i)}
                            className={`hover:${colorScheme.hover} transition-colors`}
                        >
                            <XMarkIcon className="w-3.5 h-3.5" />
                        </button>
                    </span>
                ))}
            </div>
            <div className="flex gap-2">
                <input
                    type="text"
                    placeholder={placeholder}
                    className={`flex-1 ${inputCls}`}
                    onKeyDown={handleKeyDown}
                />
                <button
                    type="button"
                    onClick={handleAdd}
                    className="px-3 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex-shrink-0"
                >
                    <PlusIcon className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};
