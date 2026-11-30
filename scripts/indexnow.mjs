// Tells Bing, Yandex, Seznam and Naver (IndexNow, which also feeds ChatGPT search through Bing) that pages changed.
// Usage: npm run indexnow --            → every URL in the live sitemap
//        npm run indexnow -- /produkt/x → just those paths
// The key is public by design: public/1539078a0bc34ec1703da4b5eef02692.txt proves the site owns it. Added 2026-11-29.
const HOST = 'beedenergy.com';
const KEY = '1539078a0bc34ec1703da4b5eef02692';
const origin = `https://${HOST}`;
let urls = process.argv.slice(2).map((p) => new URL(p, origin).href);
if (!urls.length) {
  // /sitemap.xml is an index of one sitemap per language: read each of them (<image:loc> photos don't match <loc>)
  const locs = async (u) => [...(await (await fetch(u)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  for (const sm of await locs(`${origin}/sitemap.xml`)) urls.push(...(sm.endsWith('.xml') ? await locs(sm) : [sm]));
}
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${origin}/${KEY}.txt`, urlList: urls.slice(0, 10000) }),
});
console.log(`IndexNow: ${urls.length} URLs → ${res.status} ${res.statusText}`);
