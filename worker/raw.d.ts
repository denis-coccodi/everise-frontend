// A file's text, imported with Vite's ?raw (the specs only).
declare module '*?raw' {
  const text: string;
  export default text;
}

// Files' texts by path, from Vite's import.meta.glob with ?raw (the specs only).
interface ImportMeta {
  glob(pattern: string, options: { query: '?raw'; import: 'default'; eager: true }): Record<string, string>;
}
