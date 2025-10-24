
import React, { useState, useCallback, useEffect } from 'react';
import { FileUploader } from './components/FileUploader';
import { SceneCard } from './components/SceneCard';
import { SheetCard } from './components/SheetCard';
import { MetaDataDisplay, MetaDataResult } from './components/MetaDataDisplay';
import { StorySceneDisplay, StorySceneResult } from './components/StorySceneDisplay';
import { parseTextFile, parseSheetFile, generateMetadata, readFileAsText, generateThumbnailPrompt, generateStoryScenes, ApiKeyError } from './services/fileParser'; // Import ApiKeyError
import { MoonIcon, SunIcon, TrashIcon, SparklesIcon, FilmIcon } from './components/icons';
import { LoadingAnimation } from './components/LoadingAnimation';

type Tab = 'json' | 'metadata' | 'story';
type SheetData = { headers: string[]; data: Record<string, any>[] };
type Theme = 'light' | 'dark';
type CardSize = 'sm' | 'md' | 'lg';

interface TabState {
  items: string[];
  sheetData: SheetData | null;
  copiedItems: Set<number>;
  fileName: string;
  metaData?: MetaDataResult;
  sourcePrompts?: string;
  storyScenes?: StorySceneResult[];
}

const initialTabState: TabState = {
  items: [],
  sheetData: null,
  copiedItems: new Set(),
  fileName: '',
  metaData: undefined,
  sourcePrompts: undefined,
  storyScenes: undefined,
};

const tabConfig: Record<Tab, { title: string; subtitle: string; resultText: string }> = {
  json: {
    title: 'JSON Prompt Organizer',
    subtitle: 'Upload a document with structured prompts (like JSON), and the AI will separate them by scene.',
    resultText: 'JSON Prompts',
  },
  metadata: {
    title: 'Meta Data Generator',
    subtitle: 'Generate SEO-optimized titles, descriptions, and tags for your video content.',
    resultText: 'Metadata',
  },
  story: {
    title: 'Cinematic Story Generator',
    subtitle: 'Transform your story into a sequence of professional-grade, 8-second video clips.',
    resultText: 'Scenes'
  }
};

const findPromptColumn = (headers: string[]): string => {
  if (!headers || headers.length === 0) return '';
  const promptKeywords = ['prompt', 'description', 'clip']; 

  for (const header of headers) {
    const lowerHeader = header.toLowerCase();
    for (const keyword of promptKeywords) {
      if (lowerHeader.includes(keyword)) {
        return header;
      }
    }
  }
  
  return headers[headers.length - 1];
};

interface AppProps {
  onApiKeyError: () => void;
}

const App: React.FC<AppProps> = ({ onApiKeyError }) => {
  const [activeTab, setActiveTab] = useState<Tab>('json');
  const [tabData, setTabData] = useState<Record<Tab, TabState>>({
    json: initialTabState,
    metadata: initialTabState,
    story: initialTabState,
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefreshingThumbnail, setIsRefreshingThumbnail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>('dark');
  const [cardSize, setCardSize] = useState<CardSize>('md');
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [storyInput, setStoryInput] = useState('');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    let interval: number | undefined;
    if (isLoading) {
      setLoadingProgress(0);
      interval = window.setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 95) {
            if (interval) clearInterval(interval);
            return 95;
          }
          return prev + Math.floor(Math.random() * 5) + 1;
        });
      }, 150);
    } else {
       const currentFileName = tabData[activeTab].fileName;
       const hasStoryResults = tabData.story.storyScenes && tabData.story.storyScenes.length > 0;
      if(currentFileName || hasStoryResults) setLoadingProgress(100);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isLoading, tabData, activeTab]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };
  
  const generateAndDisplayMetadata = useCallback(async (prompts: string, sourceFileName: string) => {
    setIsLoading(true);
    setError(null);
    try {
        const result = await generateMetadata(prompts);
        setTabData(prev => ({
            ...prev,
            metadata: {
                ...initialTabState,
                fileName: sourceFileName,
                metaData: result,
                sourcePrompts: prompts,
            }
        }));
        setActiveTab('metadata');
    } catch (err) {
        if (err instanceof ApiKeyError) {
          onApiKeyError();
          setError("Your API key may be invalid or unselected. Please select your API key again.");
        } else {
          setError(err instanceof Error ? err.message : 'Failed to generate metadata.');
        }
    } finally {
        setIsLoading(false);
    }
  }, [onApiKeyError]);
  
  const handleRefreshThumbnail = useCallback(async () => {
    const sourcePrompts = tabData.metadata.sourcePrompts;
    if (!sourcePrompts) {
        setError("Source prompts not found. Cannot refresh thumbnail idea.");
        return;
    }
    setIsRefreshingThumbnail(true);
    setError(null);
    try {
        const newThumbnailPrompt = await generateThumbnailPrompt(sourcePrompts); 
        setTabData(prev => {
            const currentMetadataTabState = prev.metadata;
            if (!currentMetadataTabState.metaData) return prev; // Type guard

            return {
                ...prev,
                metadata: {
                    ...currentMetadataTabState, // Spread the existing TabState for 'metadata'
                    metaData: { // Then update the 'metaData' property within it
                        ...currentMetadataTabState.metaData,
                        thumbnailPrompt: newThumbnailPrompt,
                    },
                },
            };
        });
    } catch (err) {
        if (err instanceof ApiKeyError) {
          onApiKeyError();
          setError("Your API key may be invalid or unselected. Please select your API key again.");
        } else {
          setError(err instanceof Error ? err.message : 'Failed to refresh thumbnail prompt.');
        }
    } finally {
        setIsRefreshingThumbnail(false);
    }
}, [tabData.metadata.sourcePrompts, onApiKeyError]);

  const handleGenerateStoryScenes = useCallback(async () => {
    if (!storyInput.trim()) {
        setError("Please enter a story to generate scenes.");
        return;
    }
    setIsLoading(true);
    setError(null);
    try {
        const scenes = await generateStoryScenes(storyInput);
        setTabData(prev => ({
            ...prev,
            story: {
                ...initialTabState,
                storyScenes: scenes,
            }
        }));
    } catch (err) {
        if (err instanceof ApiKeyError) {
          onApiKeyError();
          setError("Your API key may be invalid or unselected. Please select your API key again.");
        } else {
          setError(err instanceof Error ? err.message : 'Failed to generate scenes.');
        }
    } finally {
        setIsLoading(false);
    }
  }, [storyInput, onApiKeyError]);

  const handleGenerateMetadataClick = useCallback(() => {
    const currentData = tabData[activeTab];
    let allPrompts = '';

    if (currentData.items.length > 0) {
        allPrompts = currentData.items.join('\n\n---\n\n');
    } else if (currentData.sheetData) {
        const promptColumn = findPromptColumn(currentData.sheetData.headers);
        allPrompts = currentData.sheetData.data.map(row => row[promptColumn] || '').join('\n\n---\n\n');
    }

    if (allPrompts.trim()) {
        generateAndDisplayMetadata(allPrompts, currentData.fileName);
    } else {
        setError("No prompts found to generate metadata from.");
    }
  }, [activeTab, tabData, generateAndDisplayMetadata]);

  const handleFileSelect = useCallback(async (file: File) => {
    setIsLoading(true);
    setError(null);

    if (activeTab === 'metadata') {
      try {
        const textContent = await readFileAsText(file);
        if (!textContent.trim()) {
          setError('The uploaded file appears to be empty.');
          setIsLoading(false);
          return;
        }
        await generateAndDisplayMetadata(textContent, file.name);
      } catch (err) {
        if (err instanceof ApiKeyError) {
          onApiKeyError();
          setError("Your API key may be invalid or unselected. Please select your API key again.");
        } else {
          setError(err instanceof Error ? err.message : 'An unknown error occurred while processing the file for metadata.');
        }
        setIsLoading(false);
      }
      return;
    }
    
    // Reset only the current tab's data before processing
    const newTabData = {
        ...initialTabState,
        fileName: file.name,
    };

    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    const isSheetFile = ['xlsx', 'xls', 'csv'].includes(fileExtension || '');

    try {
      if (isSheetFile) {
        const parsedSheet = await parseSheetFile(file);
        if (parsedSheet.data.length === 0) {
          setError(`The file appears to be empty or in an unsupported format.`);
        }
        newTabData.sheetData = parsedSheet;
      } else {
        const parsedItems = await parseTextFile(file, activeTab);
        if (parsedItems.length === 0) {
          setError(`The AI couldn't find any ${tabConfig[activeTab].resultText.toLowerCase()} in your file. It might be empty or the content isn't structured as expected.`);
        }
        newTabData.items = parsedItems;
      }
    } catch (err) {
      if (err instanceof ApiKeyError) {
        onApiKeyError();
        setError("Your API key may be invalid or unselected. Please select your API key again.");
      } else {
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      }
      // Keep filename but clear data on error
      newTabData.items = [];
      newTabData.sheetData = null;
    } finally {
      setTabData(prev => ({...prev, [activeTab]: newTabData}));
      setIsLoading(false);
    }
  }, [activeTab, generateAndDisplayMetadata, onApiKeyError]);

  const handleCopy = useCallback((textToCopy: string, index: number) => {
    navigator.clipboard.writeText(textToCopy).then(() => {
      setTabData(prev => {
        const newCopiedItems = new Set(prev[activeTab].copiedItems);
        newCopiedItems.add(index);
        return {
            ...prev,
            [activeTab]: {
                ...prev[activeTab],
                copiedItems: newCopiedItems
            }
        };
      });
    }).catch(err => {
      console.error('Failed to copy text: ', err);
      setError('Failed to copy text to clipboard.');
    });
  }, [activeTab]);
  
  const clearCurrentTabData = useCallback(() => {
    setTabData(prev => ({
        ...prev,
        [activeTab]: initialTabState
    }));
    if (activeTab === 'story') {
      setStoryInput('');
    }
    setError(null);
  }, [activeTab]);

  const currentTabData = tabData[activeTab];
  const hasResults = currentTabData.items.length > 0 || (currentTabData.sheetData && currentTabData.sheetData.data.length > 0) || currentTabData.metaData !== undefined || (currentTabData.storyScenes && currentTabData.storyScenes.length > 0);
  const sizeOptions: CardSize[] = ['sm', 'md', 'lg'];

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 font-sans p-4 sm:p-6 lg:p-8 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-4">
          <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-brand-secondary to-blue-400">
            {tabConfig[activeTab].title}
          </h1>
          <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
            {tabConfig[activeTab].subtitle}
          </p>
        </header>

         {/* --- Global Controls --- */}
         <div className="flex justify-center md:justify-end items-center gap-4 mb-4">
            {activeTab !== 'story' && (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Card Size:</span>
                <div className="inline-flex rounded-md shadow-sm" role="group">
                  {sizeOptions.map((size, idx) => (
                    <button
                      key={size}
                      onClick={() => setCardSize(size)}
                      type="button"
                      className={`px-3 py-1 text-sm font-medium transition-colors duration-200 focus:z-10 focus:ring-2 focus:ring-blue-500
                        ${cardSize === size ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600'}
                        ${idx === 0 ? 'rounded-l-lg' : ''}
                        ${idx === sizeOptions.length - 1 ? 'rounded-r-lg' : ''}
                        border border-gray-200 dark:border-gray-600`}
                    >
                      {size.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={toggleTheme}
              className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-100 dark:focus:ring-offset-gray-800 focus:ring-blue-500 transition-colors duration-200"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <MoonIcon className="w-6 h-6" /> : <SunIcon className="w-6 h-6" />}
            </button>
        </div>


        <nav className="flex justify-center border-b border-gray-200 dark:border-gray-700 mb-8">
          {(Object.keys(tabConfig) as Tab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3 text-lg font-medium transition-colors duration-300 focus:outline-none ${
                activeTab === tab
                  ? 'border-b-2 border-brand-secondary text-brand-secondary'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              {tabConfig[tab].title}
            </button>
          ))}
        </nav>

        <main>
          {isLoading && (
            <div className="text-center">
              <LoadingAnimation />
              <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">Processing... {loadingProgress}%</p>
            </div>
          )}

          {error && (
            <div className="bg-red-100 dark:bg-red-900/50 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg relative text-center" role="alert">
              <strong className="font-bold">Error: </strong>
              <span className="block sm:inline">{error}</span>
            </div>
          )}

          {!hasResults && !isLoading && activeTab !== 'story' && (
            <FileUploader onFileSelect={handleFileSelect} />
          )}

          {!hasResults && !isLoading && activeTab === 'story' && (
             <div className="max-w-4xl mx-auto">
                <textarea
                    value={storyInput}
                    onChange={(e) => setStoryInput(e.target.value)}
                    placeholder="Paste your source story here..."
                    className="w-full h-64 p-4 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 focus:ring-2 focus:ring-brand-secondary focus:border-brand-secondary transition-colors duration-200"
                />
                <div className="text-center mt-6">
                    <button
                        onClick={handleGenerateStoryScenes}
                        className="bg-gradient-to-r from-brand-secondary to-blue-500 hover:from-blue-500 hover:to-brand-primary text-white font-bold py-3 px-6 rounded-lg shadow-lg transform hover:scale-105 transition-all duration-300 flex items-center gap-3 mx-auto"
                        disabled={isLoading}
                    >
                        <FilmIcon className="w-6 h-6" />
                        Generate Scenes
                    </button>
                </div>
            </div>
          )}

          {hasResults && !isLoading && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-semibold text-gray-700 dark:text-gray-300 truncate">
                  {currentTabData.items.length > 0 && `Found ${currentTabData.items.length} ${tabConfig[activeTab].resultText}`}
                  {currentTabData.sheetData && `Found ${currentTabData.sheetData.data.length} Rows`}
                  {currentTabData.metaData && `Generated Metadata`}
                  {currentTabData.storyScenes && `Generated ${currentTabData.storyScenes.length} Scenes`}
                   {currentTabData.fileName && ` in <span className="font-mono text-gray-500 dark:text-gray-400 text-xl">${currentTabData.fileName}</span>`}
                </h2>
                <button
                  onClick={clearCurrentTabData}
                  className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center gap-2"
                >
                  <TrashIcon className="w-5 h-5" />
                  Clear
                </button>
              </div>

              {activeTab !== 'metadata' && activeTab !== 'story' && (
                <div className="text-center my-6">
                    <button
                        onClick={handleGenerateMetadataClick}
                        className="bg-gradient-to-r from-brand-secondary to-blue-500 hover:from-blue-500 hover:to-brand-primary text-white font-bold py-3 px-6 rounded-lg shadow-lg transform hover:scale-105 transition-all duration-300 flex items-center gap-3 mx-auto"
                    >
                        <SparklesIcon className="w-6 h-6" />
                        Generate Video Metadata
                    </button>
                </div>
              )}

              {currentTabData.sheetData && currentTabData.sheetData.data.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {currentTabData.sheetData.data.map((row, index) => (
                    <SheetCard
                      key={index}
                      rowNumber={index + 1}
                      rowData={row}
                      headers={currentTabData.sheetData.headers}
                      promptColumnKey={findPromptColumn(currentTabData.sheetData.headers)}
                      isCopied={currentTabData.copiedItems.has(index)}
                      onCopy={(textToCopy) => handleCopy(textToCopy, index)}
                      cardSize={cardSize}
                    />
                  ))}
                </div>
              )}
              
              {currentTabData.items.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {currentTabData.items.map((item, index) => (
                    <SceneCard
                      key={index}
                      sceneNumber={index + 1}
                      sceneText={item}
                      isCopied={currentTabData.copiedItems.has(index)}
                      onCopy={(textToCopy) => handleCopy(textToCopy, index)}
                      cardSize={cardSize}
                    />
                  ))}
                </div>
              )}

              {currentTabData.metaData && activeTab === 'metadata' && (
                <MetaDataDisplay 
                  fileName={currentTabData.fileName}
                  metaData={currentTabData.metaData}
                  onClear={clearCurrentTabData}
                  onRefreshThumbnail={handleRefreshThumbnail}
                  isRefreshingThumbnail={isRefreshingThumbnail}
                />
              )}

              {currentTabData.storyScenes && activeTab === 'story' && (
                <StorySceneDisplay scenes={currentTabData.storyScenes} />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;