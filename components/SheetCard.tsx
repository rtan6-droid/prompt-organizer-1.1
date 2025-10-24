import React, { useState } from 'react';
import { CopyIcon, CheckIcon } from './icons';

type CardSize = 'sm' | 'md' | 'lg';

interface SheetCardProps {
  rowNumber: number;
  rowData: Record<string, any>;
  headers: string[];
  promptColumnKey: string;
  isCopied: boolean;
  onCopy: (textToCopy: string) => void;
  cardSize: CardSize;
}

const CARD_SIZE_LIMITS: Record<CardSize, number> = {
  sm: 75,
  md: 150,
  lg: 400,
};

const PromptCell: React.FC<{
  text: string;
  isCopied: boolean;
  onCopy: () => void;
  cardSize: CardSize;
}> = ({ text, isCopied, onCopy, cardSize }) => {
  const [showCheck, setShowCheck] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleCopyClick = () => {
    onCopy();
    setShowCheck(true);
    setTimeout(() => setShowCheck(false), 2000);
  };
  
  const characterLimit = CARD_SIZE_LIMITS[cardSize];
  const isTruncated = text.length > characterLimit;
  const displayedText = isExpanded || !isTruncated ? text : `${text.substring(0, characterLimit)}...`;

  return (
    <div className="flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap font-mono text-sm flex-grow break-words">{displayedText}</p>
        <button
          onClick={handleCopyClick}
          className={`
            p-2 rounded-full transition-colors duration-200 flex-shrink-0 self-start
            ${isCopied ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300'}
          `}
          aria-label="Copy prompt"
        >
          {showCheck || isCopied ? <CheckIcon className="w-5 h-5" /> : <CopyIcon className="w-5 h-5" />}
        </button>
      </div>
       {isTruncated && (
        <div className="text-right mt-2">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            {isExpanded ? 'Show Less' : 'Show More'}
          </button>
        </div>
      )}
    </div>
  )
}

export const SheetCard: React.FC<SheetCardProps> = ({ rowNumber, rowData, headers, promptColumnKey, isCopied, onCopy, cardSize }) => {
  const primaryHeader = headers.find(h => h.toLowerCase().includes('segment') || h.toLowerCase().includes('id')) || headers[0];
  const title = `${rowData[primaryHeader] || `Row ${rowNumber}`}`;

  return (
    <div className={`
      bg-white dark:bg-gray-800 rounded-xl shadow-lg transition-all duration-300 flex flex-col
      border ${isCopied ? 'border-emerald-400/80 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-900/30' : 'border-gray-200 dark:border-gray-700'}
    `}>
      <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="font-bold text-lg text-gray-800 dark:text-gray-200 truncate">{primaryHeader}: {title}</h3>
      </div>
      <div className="p-4 flex-grow space-y-4">
        {headers.map((header) => {
          const isPromptColumn = header === promptColumnKey;
          const cellData = rowData[header] ? String(rowData[header]) : '';
          const textToCopy = isPromptColumn ? `SCENE:${rowNumber} ${cellData}` : '';

          return (
            <div key={header}>
              <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-1">{header}</h4>
              {isPromptColumn ? (
                 <PromptCell 
                    text={`SCENE:${rowNumber} ${cellData}`}
                    isCopied={isCopied}
                    onCopy={() => onCopy(textToCopy)}
                    cardSize={cardSize}
                 />
              ) : (
                <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap font-mono text-sm break-words">{cellData}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};