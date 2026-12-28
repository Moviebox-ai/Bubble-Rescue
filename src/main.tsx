import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './firebase.ts';
import './index.css';
import {enforceAllowedHost} from './security/domain-guard.ts';

if (enforceAllowedHost()) {
  createRoot(document.getElementById('root')!).render(<App />);
}
