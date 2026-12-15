/// <reference types="vite/client" />

declare module '*.module.css' {
  const clases: { readonly [nombre: string]: string };
  export default clases;
}
