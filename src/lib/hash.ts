import { useEffect, useState } from 'react';

export function readHashParam(name: string): string {
  const query = window.location.hash.split('?')[1] ?? '';
  return new URLSearchParams(query).get(name) ?? '';
}

export function useHashParam(name: string): string {
  const [value, setValue] = useState(() => readHashParam(name));
  useEffect(() => {
    const onChange = () => setValue(readHashParam(name));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, [name]);
  return value;
}

export function navigateWithParams(route: string, params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  window.location.hash = query ? `#/${route}?${query}` : `#/${route}`;
}
