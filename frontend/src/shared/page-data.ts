export function readPageData<T>(): T | undefined {
  const script = document.getElementById('react-page-data');
  if (script?.textContent) return JSON.parse(script.textContent) as T;
}
