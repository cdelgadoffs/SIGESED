import { useEffect, useState } from 'react';

export function useAhora(intervalo = 60000) {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), intervalo);
    return () => clearInterval(id);
  }, [intervalo]);
  return ahora;
}
