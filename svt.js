// Henter SVT Play sin «Populärt»-liste og sender topp 10 til appen.
const URL_ = 'https://www.svtplay.se/lista/toplist_start/populart';
const dec = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const SKIP = /^\/(kategori|kanaler|sok|mitt|lista|installningar|kontakt|om|hjalp|kanal)(\/|$|-)/;

module.exports = async (req, res) => {
  try {
    const r = await fetch(URL_, { headers: { 'user-agent': 'Mozilla/5.0 (Filmkveld)', 'accept-language': 'sv-SE,sv;q=0.9' } });
    if (!r.ok) throw new Error('svt ' + r.status);
    const html = await r.text();
    const out = [], seen = new Set();
    const re = /<a\b[^>]*href="(\/[^"#?]*)"[^>]*>([\s\S]*?)<\/a>/g;
    let m;
    while ((m = re.exec(html)) && out.length < 10) {
      const href = m[1], inner = m[2];
      if (href === '/' || seen.has(href) || SKIP.test(href)) continue;
      const parts = inner.replace(/<[^>]+>/g, '\n').split('\n').map(x => dec(x).trim()).filter(Boolean);
      const hasImg = /<(img|picture)\b/i.test(inner);
      if (!parts.length || (!hasImg && parts.length < 2)) continue;
      const img = ((inner.match(/\ssrc="(https:\/\/[^"]+)"/) || inner.match(/srcset="(https:\/\/[^"\s]+)/) || [])[1] || '').replace(/&amp;/g, '&');
      seen.add(href);
      out.push({ title: parts[0].slice(0, 120), sub: (parts[1] || '').slice(0, 160), url: 'https://www.svtplay.se' + href, img });
    }
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
    res.status(200).json({ items: out, fetched: new Date().toISOString() });
  } catch (e) {
    res.status(502).json({ error: 'Fikk ikke hentet SVT Play' });
  }
};
