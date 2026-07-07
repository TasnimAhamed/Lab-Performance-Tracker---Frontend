import { GoogleOAuthProvider } from '@react-oauth/google'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
createRoot(document.getElementById('root')).render(
  <StrictMode>
<GoogleOAuthProvider clientId={googleClientId}>
    <BrowserRouter>
      <Toaster position="top-right" />
      <App />
  </BrowserRouter> 
</GoogleOAuthProvider>
  </StrictMode>,
)
