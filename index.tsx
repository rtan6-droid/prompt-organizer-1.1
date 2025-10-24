
import React from 'react';
import { createRoot } from 'react-dom/client';
import ApiKeyInitializer from './ApiKeyInitializer'; // Import the new initializer component

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ApiKeyInitializer /> {/* Render the ApiKeyInitializer */}
  </React.StrictMode>
);
