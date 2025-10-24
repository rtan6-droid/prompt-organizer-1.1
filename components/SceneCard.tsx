import React, { useState } from 'react';
import { CopyIcon, CheckIcon } from './icons';

type CardSize = 'sm' | 'md' | 'lg';

interface SceneCardProps {
  sceneNumber: number;
  sceneText: string;
  isCopied: boolean;
  onCopy: (textToCopy: string) => void;
  cardSize: CardSize;
}

const CARD_SIZE_LIMITS: Record<CardSize, number> = {
  sm: 100,
  md: 250,
  lg: 500,
};

const getTitleAndContent = (sceneText: string, sceneNumber: number): { title: string; content: string } => {
    const trimmedText = sceneText.trim();
    if (!trimmedText) {
      return { title: `Item ${sceneNumber}`, content: '' };
    }
    const lines = trimmedText.split('\n');
    const firstLine = lines[0].trim();
    const firstLineUpper = firstLine.toUpperCase();
    
    const sceneMatch = firstLineUpper.match(/"?(SCENE\s*\d+)"?/);
    if (sceneMatch && sceneMatch[1]) {
        const sceneTitle = sceneMatch[1];
        return { title: sceneTitle, content: sceneText };
    }

    if (firstLineUpper.startsWith('INT.') || firstLineUpper.startsWith('EXT.')) {
      const content = lines.slice(1).join('\n').trim();
      return { title: firstLine, content: content };
    }
    
    if (firstLine.toLowerCase().startsWith('scene ')) {
      const content = lines.slice(1).join('\n').trim();
      return { title: firstLine, content: content };
    }

    return { title: `Prompt ${sceneNumber}`, content: sceneText };
};

export const SceneCard: React.FC<SceneCardProps> = ({ sceneNumber, sceneText, isCopied, onCopy, cardSize }) => {
  const [showCheck, setShowCheck] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const { title, content } = getTitleAndContent(sceneText, sceneNumber);
  
  const handleCopyClick = () => {
    const textToCopy = sceneText;
    onCopy(textToCopy);
    setShowCheck(true);
    setTimeout(() => setShowCheck(false), 2000);
  };

  const characterLimit = CARD_SIZE_LIMITS[cardSize];
  const isTruncated = content.length > characterLimit;
  const displayedContent = isExpanded || !isTruncated ? content : `${content.substring(0, characterLimit)}...`;

  return (
    <div className={`
      bg-white dark:bg-gray-800 rounded-xl shadow-lg transition-all duration-300 flex flex-col
      border ${isCopied ? 'border-emerald-400/80 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-900/30' : 'border-gray-200 dark:border-gray-700'}
    `}>
      <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="font-bold text-lg text-gray-800 dark:text-gray-200 truncate">{title}</h3>
        <button
          onClick={handleCopyClick}
          className={`
            p-2 rounded-full transition-colors duration-200 
            ${isCopied ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300'}
          `}
          aria-label="Copy prompt"
        >
          {showCheck || isCopied ? <CheckIcon className="w-5 h-5" /> : <CopyIcon className="w-5 h-5" />}
        </button>
      </div>
      <div className="p-4 flex-grow">
        <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap font-mono text-sm">{displayedContent}</p>
      </div>
      {isTruncated && (
        <div className="p-4 pt-0 text-right">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            {isExpanded ? 'Show Less' : 'Show More'}
          </button>
        </div>
      )}
    </div>
  );
};