import Visitor from '../models/Visitor.js';
import { escapeRegex } from '../middleware/sanitize.js';

const parseUserAgent = (ua = '') => {
  const s = ua.toLowerCase();
  let device = 'Desktop';
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    device = 'Tablet';
  } else if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) {
    device = 'Mobile';
  }

  let browser = 'Other';
  if (s.includes('edg/')) browser = 'Edge';
  else if (s.includes('opr/') || s.includes('opera')) browser = 'Opera';
  else if (s.includes('chrome/') && !s.includes('edg/')) browser = 'Chrome';
  else if (s.includes('safari/') && !s.includes('chrome/')) browser = 'Safari';
  else if (s.includes('firefox/')) browser = 'Firefox';

  let os = 'Other';
  if (s.includes('android')) os = 'Android';
  else if (s.includes('iphone') || s.includes('ipad') || s.includes('ios')) os = 'iOS';
  else if (s.includes('windows')) os = 'Windows';
  else if (s.includes('mac os') || s.includes('macintosh')) os = 'macOS';
  else if (s.includes('linux')) os = 'Linux';

  return { device, browser, os };
};

const cleanReferrer = (ref = '') => {
  if (!ref || typeof ref !== 'string') return 'Direct';
  try {
    const u = new URL(ref);
    if (u.hostname.includes('colournest.in') || u.hostname === 'localhost') return 'Direct';
    return u.hostname.replace(/^www\./, '');
  } catch {
    return 'Direct';
  }
};

const BOT_UA_REGEX =
  /bot|crawler|spider|googlebot|adsbot|mediapartners|bingbot|facebookexternalhit|meta-externalagent|pinterest|headlesschrome|lighthouse|slurp|duckduckbot|baiduspider|yandex|ahrefs|semrush|vercel|uptime|curl|wget|python-requests/i;

const getIgnoredIps = () => {
  const extra = (process.env.IGNORED_VISITOR_IPS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set(['110.227.58.135', ...extra]));
};

const isBotRequest = (ua = '', ip = '') => {
  if (!ua || BOT_UA_REGEX.test(ua)) return true;
  if (ip.startsWith('66.249.') || ip.startsWith('173.252.')) return true;
  return false;
};

export const trackVisitor = async (req, res) => {
  try {
    const { visitorId, path = '/', referrer = '' } = req.body || {};
    if (typeof visitorId !== 'string' || !visitorId.trim()) {
      return res.status(400).json({ success: false });
    }

    const ua = req.headers['user-agent'] || '';
    const ip =
      (req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : '') ||
      req.ip ||
      '';

    if (getIgnoredIps().includes(ip)) {
      return res.json({ success: true, ignored: 'ignored_ip' });
    }

    if (isBotRequest(ua, ip)) {
      return res.json({ success: true, ignored: 'bot' });
    }

    const { device, browser, os } = parseUserAgent(ua);

    const country = req.headers['x-vercel-ip-country'] ? decodeURIComponent(String(req.headers['x-vercel-ip-country'])) : '';
    const region = req.headers['x-vercel-ip-country-region']
      ? decodeURIComponent(String(req.headers['x-vercel-ip-country-region']))
      : '';
    const city = req.headers['x-vercel-ip-city'] ? decodeURIComponent(String(req.headers['x-vercel-ip-city'])) : '';

    const cleanPath = typeof path === 'string' ? path.slice(0, 200) : '/';
    const refSource = cleanReferrer(referrer);

    await Visitor.findOneAndUpdate(
      { visitorId: visitorId.trim().slice(0, 80) },
      {
        $set: {
          ip,
          device,
          browser,
          os,
          ...(country && { country }),
          ...(region && { region }),
          ...(city && { city }),
          lastPage: cleanPath,
          lastVisitedAt: new Date(),
        },
        $setOnInsert: {
          landingPage: cleanPath,
          referrer: refSource,
        },
        $inc: { pageViews: 1 },
      },
      { upsert: true }
    );

    res.json({ success: true });
  } catch {
    res.status(200).json({ success: false });
  }
};

export const getAdminVisitors = async (req, res, next) => {
  try {
    const { search, device } = req.query;
    const ignoredIps = getIgnoredIps();
    const baseFilter = { ip: { $nin: ignoredIps } };
    const filter = { ...baseFilter };
    if (device && device !== 'all') {
      filter.device = device;
    }
    if (search) {
      const safe = escapeRegex(search);
      filter.$or = [
        { city: { $regex: safe, $options: 'i' } },
        { country: { $regex: safe, $options: 'i' } },
        { region: { $regex: safe, $options: 'i' } },
        { ip: { $regex: safe, $options: 'i' } },
        { lastPage: { $regex: safe, $options: 'i' } },
        { referrer: { $regex: safe, $options: 'i' } },
        { browser: { $regex: safe, $options: 'i' } },
      ];
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [visitors, totalVisitors, todayVisitors, mobileCount, desktopCount, allForAgg] = await Promise.all([
      Visitor.find(filter).sort({ lastVisitedAt: -1 }).limit(150),
      Visitor.countDocuments(baseFilter),
      Visitor.countDocuments({ ...baseFilter, lastVisitedAt: { $gte: startOfToday } }),
      Visitor.countDocuments({ ...baseFilter, device: 'Mobile' }),
      Visitor.countDocuments({ ...baseFilter, device: 'Desktop' }),
      Visitor.find(baseFilter).select('pageViews lastPage'),
    ]);

    const totalPageViews = allForAgg.reduce((sum, v) => sum + (v.pageViews || 1), 0);
    const pageCounts = new Map();
    for (const v of allForAgg) {
      const p = v.lastPage || '/';
      pageCounts.set(p, (pageCounts.get(p) || 0) + 1);
    }
    const topPages = Array.from(pageCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([page, count]) => ({ page, count }));

    res.json({
      success: true,
      summary: {
        totalVisitors,
        todayVisitors,
        totalPageViews,
        mobileCount,
        desktopCount,
      },
      topPages,
      visitors,
    });
  } catch (error) {
    next(error);
  }
};
