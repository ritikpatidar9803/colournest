import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../services/api';
import { trackMetaEvent } from '../utils/seo';

const getVisitorId = () => {
  try {
    let id = localStorage.getItem('colournest_visitor_id');
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('colournest_visitor_id', id);
    }
    return id;
  } catch {
    return `v_${Date.now()}`;
  }
};

export default function ScrollToTop() {
  const { pathname } = useLocation();
  const isFirstLoad = useRef(true);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

    if (!pathname.startsWith('/admin')) {
      api
        .post('/visitors/track', {
          visitorId: getVisitorId(),
          path: pathname,
          referrer: document.referrer || '',
        })
        .catch(() => {});
    }

    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      return; // Initial PageView is already fired in index.html
    }
    trackMetaEvent('PageView');
  }, [pathname]);

  return null;
}
