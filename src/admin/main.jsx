import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/montserrat/latin-400.css'
import '@fontsource/montserrat/latin-500.css'
import '@fontsource/montserrat/latin-600.css'
import '@fontsource/montserrat/latin-700.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './admin.css'
import AdminApp from './AdminApp.jsx'

createRoot(document.getElementById('root')).render(<StrictMode><AdminApp /></StrictMode>)
