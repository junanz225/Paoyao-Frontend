import React from 'react';
import ReactDOM from 'react-dom/client';
import { applyLook, loadLook } from "./utilities/theme";
import App from './App.tsx';
import './index.css';

applyLook(loadLook()); // before the first paint, so the default color never flashes

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<React.StrictMode><App /></React.StrictMode>);