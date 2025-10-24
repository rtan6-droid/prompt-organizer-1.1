import React, { useState, useCallback } from 'react';
import { CopyIcon, CheckIcon, RefreshIcon } from './icons';

export interface MetaDataResult {
  titles: { title: string; score: number }[];
  description: string;
  tags: string;
  thumbnailPrompt: string;
}

interface MetaDataDisplayProps {
  fileName: string;
  metaData: MetaDataResult;
  onClear: () => void;
  onRefreshThumbnail: () => void;
  isRefreshingThumbnail: boolean;
}

interface CopiedState {
    [key: string]: boolean;
}

const CopyButton: React.FC<{ onCopy: () => void; isCopied: boolean; label?: string; }> = ({ onCopy, isCopied, label = 'Copy' }) => (
    <button
        onClick={onCopy}
        className={`p-2 rounded-full transition-colors duration-200 ${isCopied ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300'}`}
        aria-label={label}
    >
        {isCopied ? <CheckIcon className="w-5 h-5" /> : <CopyIcon className="w-5 h-5" />}
    </button>
);

export const MetaDataDisplay: React.FC<MetaDataDisplayProps> = ({ fileName, metaData, onClear, onRefreshThumbnail, isRefreshingThumbnail }) => {
  const [copiedStates, setCopiedStates] = useState<CopiedState>({});

  const handleCopy = useCallback((key: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
        setCopiedStates(prev => ({ ...prev, [key]: true }));
        setTimeout(() => {
            setCopiedStates(prev => ({ ...prev, [key]: false }));
        }, 2000);
    });
  }, []);

  return (
    <div className="space-y-8">
      {/* Titles Section */}
      <div className="bg-white dark:bg-gray-800/50 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 overflow-hidden">
        <h3 className="text-xl font-bold p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">🏆 Best Title Options</h3>
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
          {metaData.titles.map((title, index) => (
            <li key={index} className="p-4 flex justify-between items-center hover:bg-gray-50/50 dark:hover:bg-gray-900/20 transition-colors duration-200">
              <div className="flex-grow mr-4">
                <p className="font-semibold text-gray-800 dark:text-gray-200">{title.title}</p>
                <span className="text-sm font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300 px-2 py-0.5 rounded-full">
                  Score: {title.score}
                </span>
              </div>
              <CopyButton
                onCopy={() => handleCopy(`title-${index}`, title.title)}
                isCopied={!!copiedStates[`title-${index}`]}
                label={`Copy title ${index + 1}`}
              />
            </li>
          ))}
        </ul>
      </div>

      {/* Thumbnail Prompt Section */}
      <div className="bg-white dark:bg-gray-800/50 rounded-xl shadow-md border border-gray-200 dark:border-gray-700">
        <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-bold">🎨 Thumbnail Prompt</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={onRefreshThumbnail}
              disabled={isRefreshingThumbnail}
              className="p-2 rounded-full transition-colors duration-200 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Refresh thumbnail prompt"
            >
              <RefreshIcon className={`w-5 h-5 ${isRefreshingThumbnail ? 'animate-spin' : ''}`} />
            </button>
            <CopyButton
              onCopy={() => handleCopy('thumbnail', metaData.thumbnailPrompt)}
              isCopied={!!copiedStates['thumbnail']}
              label="Copy thumbnail prompt"
            />
          </div>
        </div>
        <div className="p-4">
          <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap font-mono text-sm bg-gray-100 dark:bg-gray-900/50 p-3 rounded-lg">
              {metaData.thumbnailPrompt}
          </p>
        </div>
      </div>

      {/* Description Section */}
       <div className="bg-white dark:bg-gray-800/50 rounded-xl shadow-md border border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-bold">📝 Video Description</h3>
            <CopyButton
                onCopy={() => handleCopy('description', metaData.description)}
                isCopied={!!copiedStates['description']}
                label="Copy description"
              />
          </div>
          <div className="p-4">
            <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap">{metaData.description}</p>
          </div>
       </div>

      {/* Tags Section */}
      <div className="bg-white dark:bg-gray-800/50 rounded-xl shadow-md border border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-bold">🏷️ YouTube Tags</h3>
            <CopyButton
                onCopy={() => handleCopy('tags', metaData.tags)}
                isCopied={!!copiedStates['tags']}
                label="Copy all tags"
              />
          </div>
          <div className="p-4">
            <p className="text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-900/50 p-3 rounded-lg font-mono text-sm leading-relaxed">
                {metaData.tags}
            </p>
            <p className="text-right text-sm text-gray-500 dark:text-gray-400 mt-2">
                {metaData.tags.length} Characters
            </p>
          </div>
       </div>
    </div>
  );
};