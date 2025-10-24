
import React, { useState, useEffect, useCallback } from 'react';
import App from './App';
import { SparklesIcon, FilmIcon } from './components/icons'; // Reusing icons from existing components
import { LoadingAnimation } from './components/LoadingAnimation';

const ApiKeyInitializer: React.FC = () => {
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null); // New error state

  const checkApiKey = useCallback(async () => {
    setIsLoading(true);
    setError(null); // Clear previous errors
    try {
      // More robust defensive check for window.aistudio
      if (typeof window.aistudio !== 'object' || window.aistudio === null || !window.aistudio.hasSelectedApiKey) {
        console.warn("window.aistudio object or hasSelectedApiKey method not found. Assuming no API key selected or environment not ready.");
        setError("The API key management system is not available. Please ensure the application is running in a supported environment.");
        setHasApiKey(false);
        return;
      }
      const selected = await window.aistudio.hasSelectedApiKey();
      setHasApiKey(selected);
    } catch (e) {
      console.error("Error checking API key:", e);
      setError("Failed to check API key status. Please try again.");
      setHasApiKey(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkApiKey();
  }, [checkApiKey]);

  const handleSelectApiKey = useCallback(async () => {
    setIsLoading(true);
    setError(null); // Clear previous errors
    try {
      if (typeof window.aistudio !== 'object' || window.aistudio === null || !window.aistudio.openSelectKey) {
        console.error("window.aistudio object or openSelectKey method not found. Cannot open key selection dialog.");
        setError("API key selection is not available in this environment.");
        setHasApiKey(false);
        return;
      }
      await window.aistudio.openSelectKey();
      // Assume success immediately to mitigate race condition as per guidelines.
      // The `App` component will handle actual API key failures.
      setHasApiKey(true);
    } catch (e) {
      console.error("Error opening API key selection dialog:", e);
      setError("Failed to open API key selection dialog. Please try again.");
      setHasApiKey(false); // If selection fails, go back to require key
    } finally {
      setIsLoading(false);
    }
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 p-4 transition-colors duration-300">
        <LoadingAnimation />
        <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">Checking for API key...</p>
      </div>
    );
  }

  if (!hasApiKey) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 p-4 transition-colors duration-300">
        <div className="max-w-md text-center p-8 bg-gray-50 dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
          <SparklesIcon className="mx-auto h-16 w-16 text-brand-secondary mb-4" />
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Gemini API Key Required</h2>
          {error && ( // Display error message here
            <div className="bg-red-100 dark:bg-red-900/50 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg relative text-center mb-4" role="alert">
              <span className="block sm:inline">{error}</span>
            </div>
          )}
          <p className="text-lg text-gray-600 dark:text-gray-400 mb-6">
            To use this application, please select your Google Gemini API key. This helps us access the powerful AI models for prompt organization, metadata generation, and cinematic story scene creation.
          </p>
          <button
            onClick={handleSelectApiKey}
            className="bg-gradient-to-r from-brand-secondary to-blue-500 hover:from-blue-500 hover:to-brand-primary text-white font-bold py-3 px-6 rounded-lg shadow-lg transform hover:scale-105 transition-all duration-300 flex items-center gap-3 mx-auto"
            disabled={isLoading} // Disable button while loading or processing
          >
            <FilmIcon className="w-6 h-6" />
            Select Gemini API Key
          </button>
          <p className="mt-6 text-sm text-gray-500 dark:text-gray-400">
            Learn more about billing: <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-brand-primary hover:underline dark:text-brand-secondary">ai.google.dev/gemini-api/docs/billing</a>
          </p>
        </div>
      </div>
    );
  }

  return <App onApiKeyError={checkApiKey} />;
};

export default ApiKeyInitializer;
