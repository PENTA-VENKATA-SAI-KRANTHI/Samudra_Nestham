import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import logo from './assets/logo.webp';

document.head.append(Object.assign(document.createElement('link'), { rel: 'icon', href: logo }));

createRoot(document.getElementById('root')).render(<App />);
