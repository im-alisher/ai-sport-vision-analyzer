import { Link, useLocation } from 'react-router-dom';
import { Compass, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

function isUploadPath(pathname: string): boolean {
  return pathname.startsWith('/upload');
}

export default function NotFoundPage() {
  const { pathname } = useLocation();
  const uploadComingSoon = isUploadPath(pathname);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/15 to-cyan-500/15 text-indigo-600 ring-1 ring-inset ring-indigo-500/20 dark:text-indigo-300">
        {uploadComingSoon ? <Upload className="h-6 w-6" /> : <Compass className="h-6 w-6" />}
      </span>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">
        {uploadComingSoon ? 'Upload module is on its way' : 'Page not found'}
      </h1>
      <p className="mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
        {uploadComingSoon
          ? 'Drag & drop video upload ships in the next release of SportVision AI.'
          : 'The page you are looking for does not exist or has been moved.'}
      </p>
      <Link to="/" className="mt-6 contents">
        <Button variant="secondary">Back to home</Button>
      </Link>
    </div>
  );
}
