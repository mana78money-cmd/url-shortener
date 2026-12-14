// Простое определение устройства и браузера по заголовку User-Agent
function parseUserAgent(ua = '') {
  let device = 'desktop';
  if (/bot|crawl|spider|slurp/i.test(ua)) device = 'bot';
  else if (/ipad|tablet/i.test(ua)) device = 'tablet';
  else if (/mobi|android|iphone/i.test(ua)) device = 'mobile';

  let browser = 'Other';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
  else if (/safari/i.test(ua)) browser = 'Safari';

  return { device, browser };
}

module.exports = { parseUserAgent };
