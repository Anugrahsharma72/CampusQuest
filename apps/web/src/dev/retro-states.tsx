import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import RetroStatesPreview from './RetroStatesPreview';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RetroStatesPreview />
  </StrictMode>,
);
