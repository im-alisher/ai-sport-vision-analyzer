import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/context/theme-context';
import LandingPage from '@/pages/landing-page';
import UploadPage from '@/pages/upload-page';
import AnalysisPage from '@/pages/analysis-page';
import NotFoundPage from '@/pages/not-found-page';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/analyses/:analysisId" element={<AnalysisPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
