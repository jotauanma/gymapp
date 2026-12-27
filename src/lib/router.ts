import { useEffect, useState } from 'react';

export function getHashPath(): string {
  const hash = window.location.hash;
  if (!hash || hash === '#') return '/';
  return hash.startsWith('#') ? hash.slice(1) : hash;
}

export function navigate(path: string): void {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (getHashPath() !== normalized) {
    window.location.hash = `#${normalized}`;
  }
}

export function useHashRoute(): string {
  const [path, setPath] = useState<string>(() => getHashPath());

  useEffect(() => {
    const onHashChange = () => setPath(getHashPath());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return path;
}
