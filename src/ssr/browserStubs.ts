// Stores read localStorage when they are created. On the server it is always empty.
// Must be the first import of entry-server.tsx
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
})
