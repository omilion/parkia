import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { DataProvider } from './app/DataProvider';
import { PwaUpdatePrompt } from './app/PwaUpdatePrompt';
// Fuentes servidas desde Parkia (no desde Google Fonts): no se entrega la IP de cada visitante a terceros
// y la fuente queda disponible sin conexion. Solo el subconjunto latino y los pesos que se usan.
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/lato/latin-400.css';
import '@fontsource/lato/latin-700.css';
import '@fontsource/lato/latin-900.css';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DataProvider><App /><PwaUpdatePrompt /></DataProvider>
  </StrictMode>,
);
