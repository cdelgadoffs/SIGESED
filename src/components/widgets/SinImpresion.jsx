import { useEffect } from 'react';
import '../../styles/widgets/SinImpresion.css';

export default function SinImpresion() {
  useEffect(() => {
    document.documentElement.classList.add('widget-sin-impresion');
    return () => document.documentElement.classList.remove('widget-sin-impresion');
  }, []);
  return null;
}
