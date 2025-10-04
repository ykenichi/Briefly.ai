export const isDemoMode = (() => {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('demo')) return true;
  } catch {}
  // Also allow Vite env flag
  // @ts-ignore
  return import.meta?.env?.VITE_DEMO_MODE === 'true';
})();
