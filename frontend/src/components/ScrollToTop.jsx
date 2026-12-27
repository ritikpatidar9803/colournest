import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { trackMetaEvent } from '../utils/seo';

export default function ScrollToTop() {
  const { pathname } = useLocation();
  const isFirstLoad = useRef(true);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      return; // Initial PageView is already fired in index.html
    }
    trackMetaEvent('PageView');
  }, [pathname]);

  return null;
}
