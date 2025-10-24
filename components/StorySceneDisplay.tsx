import React, { useState, useCallback } from 'react';
import { CopyIcon, CheckIcon } from './icons';

export interface StorySceneResult {
  sceneNarration: string;
  isSilent: boolean;
  firstFramePrompt: string;
  lastFramePrompt: string;
  videoConnectionPrompt: string;
}

interface StorySceneDisplayProps {
  scenes: StorySceneResult[];
}

interface CopiedState {
    [key: string]: boolean;
}

const EditablePromptField: React.FC<{
    label: string;
    value: string;
    onChange: (newValue: string) => void;
    onCopy: () => void;
    isCopied: boolean;
}> = ({ label, value, onChange, onCopy, isCopied }) => (
    <div>
        <div className="flex justify-between items-center mb-1">
            <label className="text-sm font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">{label}</label>
            <button
                onClick={onCopy}
                className={`p-1.5 rounded-full transition-colors duration-200 ${isCopied ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300'}`}
                aria-label={`Copy ${label}`}
            >
                {isCopied ? <CheckIcon className="w-4 h-4" /> : <CopyIcon className="w-4 h-4" />}
            </button>
        </div>
        <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full h-28 p-3 font-mono text-sm bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-brand-secondary focus:border-brand-secondary transition-colors duration-200"
        />
    </div>
);

export const StorySceneDisplay: React.FC<StorySceneDisplayProps> = ({ scenes }) => {
    const [editableScenes, setEditableScenes] = useState<StorySceneResult[]>(scenes);
    const [copiedStates, setCopiedStates] = useState<CopiedState>({});

    const handleEdit = (sceneIndex: number, field: keyof StorySceneResult, value: string) => {
        const newScenes = [...editableScenes];
        const sceneToUpdate = { ...newScenes[sceneIndex] };
        (sceneToUpdate[field] as string) = value;
        newScenes[sceneIndex] = sceneToUpdate;
        setEditableScenes(newScenes);
    };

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
            {editableScenes.map((scene, index) => (
                <div key={index} className="bg-white dark:bg-gray-800/50 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <header className="p-4 bg-gray-50 dark:bg-gray-900/40 border-b border-gray-200 dark:border-gray-700">
                        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">Scene {index + 1}</h2>
                        {scene.isSilent ? (
                           <span className="text-sm font-medium bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-300 px-2.5 py-1 rounded-full">
                             Silent Scene
                           </span>
                        ) : (
                            <p className="mt-1 text-md text-gray-600 dark:text-gray-300 italic">"{scene.sceneNarration}"</p>
                        )}
                    </header>
                    <div className="p-6 space-y-6">
                        <EditablePromptField
                            label="First Frame Prompt"
                            value={scene.firstFramePrompt}
                            onChange={(value) => handleEdit(index, 'firstFramePrompt', value)}
                            onCopy={() => handleCopy(`ffp-${index}`, scene.firstFramePrompt)}
                            isCopied={!!copiedStates[`ffp-${index}`]}
                        />
                        <EditablePromptField
                            label="Last Frame Prompt"
                            value={scene.lastFramePrompt}
                            onChange={(value) => handleEdit(index, 'lastFramePrompt', value)}
                            onCopy={() => handleCopy(`lfp-${index}`, scene.lastFramePrompt)}
                            isCopied={!!copiedStates[`lfp-${index}`]}
                        />
                        <EditablePromptField
                            label="Video Connection Prompt"
                            value={scene.videoConnectionPrompt}
                            onChange={(value) => handleEdit(index, 'videoConnectionPrompt', value)}
                            onCopy={() => handleCopy(`vcp-${index}`, scene.videoConnectionPrompt)}
                            isCopied={!!copiedStates[`vcp-${index}`]}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
};
