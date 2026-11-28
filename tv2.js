// Henter TV 2 Play sine lister: «10 på topp nå» (serier) og «10 på topp i dag» (filmer).
const dec = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&aring;/g, 'å').replace(/&oslash;/g, 'ø').replace(/&aelig;/g, 'æ');
const fromSlug = p => {
  let t = p.split('/').pop().replace(/-[a-z0-9]{8}$/, '').replace(/-(norsk|original)-tale$/, '');
  t = t.split('-').map(w => w.replace(/aa/g, 'å').replace(/oe/g, 'ø').replace(/ae/g, 'æ')).join(' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const attr = (s, n) => { const m = s.match(new RegExp('\\s' + n + '="([^"]+)"', 'i')); return m ? dec(m[1]).trim() : ''; };

function grab(html, headings, kind) {
  let i = -1;
  for (const h of headings) { i = html.indexOf(h); if (i >= 0) break; }
  const part = i >= 0 ? html.slice(i) : html;
  const re = /<a\b([^>]*?)href="(\/(serier|film)\/[^"#?]+)"([^>]*)>([\s\S]*?)<\/a>/g;
  const out = [], seen = new Set();
  let m;
  while ((m = re.exec(part)) && out.length < 10) {
    if (m[3] !== kind || seen.has(m[2])) continue;
    seen.add(m[2]);
    const a = m[1] + ' ' + m[4], inner = m[5];
    const img = inner.match(/<img\b[^>]*>/i);
    const texts = inner.replace(/<[^>]+>/g, '\n').split('\n').map(x => dec(x).trim()).filter(x => x && !/^\d+$/.test(x));
    const title = attr(a, 'aria-label') || attr(a, 'title') || (img && attr(img[0], 'alt')) || texts[0] || fromSlug(m[2]);
    const src = img ? (attr(img[0], 'src') || (attr(img[0], 'srcset').split(/\s/)[0] || '')) : '';
    out.push({ title: title.slice(0, 120), sub: '', url: 'https://play.tv2.no' + m[2], img: /^https:\/\//.test(src) ? src : '' });
  }
  return out;
}

module.exports = async (req, res) => {
  try {
    const kind = (req.query && req.query.type) === 'film' ? 'film' : 'serier';
    const r = await fetch('https://play.tv2.no/', { headers: { 'user-agent': 'Mozilla/5.0 (Filmkveld)', 'accept-language': 'nb-NO,nb;q=0.9' } });
    if (!r.ok) throw new Error('tv2 ' + r.status);
    const html = await r.text();
    const items = kind === 'film'
      ? grab(html, ['10 på topp i dag', '10 p&aring; topp i dag'], 'film')
      : grab(html, ['10 på topp nå', '10 p&aring; topp n&aring;'], 'serier');
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
    res.status(200).json({ items, fetched: new Date().toISOString() });
  } catch (e) {
    res.status(502).json({ error: 'Fikk ikke hentet TV 2 Play' });
  }
};
