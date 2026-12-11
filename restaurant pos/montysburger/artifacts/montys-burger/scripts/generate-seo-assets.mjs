import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(await readFile(path.join(root, 'seo-pages.json'), 'utf8'));
const menu = JSON.parse(await readFile(path.join(root, 'menu.json'), 'utf8'));
const faqs = JSON.parse(await readFile(path.join(root, 'src/faq-content.json'), 'utf8'));
const siteUrl = config.siteUrl.replace(/\/+$/, '');
const indexHtml = await readFile(path.join(root, 'dist/index.html'), 'utf8');
const productImages = {
  MENU_ITEM_001: '/assets/menu/chicken-smash-burger.webp',
  MENU_ITEM_002: '/assets/menu/double-smash-burger.webp',
  MENU_ITEM_003: '/assets/menu/paneer-burger.webp',
  MENU_ITEM_004: '/assets/menu/bang-bang-dip.jpg',
  MENU_ITEM_005: '/assets/menu/cheesy-dip.jpg',
  MENU_ITEM_006: '/assets/menu/crinkle-fries.webp',
  MENU_ITEM_007: '/assets/menu/crinkle-fries.webp',
  MENU_ITEM_008: '/assets/menu/crinkle-fries.webp',
  MENU_ITEM_009: '/assets/menu/crinkle-fries.webp',
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function urlFor(pathname) {
  return `${siteUrl}${pathname === '/' ? '/' : pathname}`;
}

function replaceMeta(html, key, tag) {
  const safeKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`<meta\\b(?=[^>]*\\bdata-seo="${safeKey}")[^>]*>`, 'i');
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `  ${tag}\n  </head>`);
}

function replaceLink(html, key, tag) {
  const safeKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`<link\\b(?=[^>]*\\bdata-seo="${safeKey}")[^>]*>`, 'i');
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `  ${tag}\n  </head>`);
}

function setMeta(html, key, value, property = false) {
  const attribute = property ? 'property' : 'name';
  return replaceMeta(
    html,
    `${attribute}:${key}`,
    `<meta ${attribute}="${escapeHtml(key)}" content="${escapeHtml(value)}" data-seo="${attribute}:${escapeHtml(key)}" />`,
  );
}

function removeMeta(html, key) {
  const safeKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return html.replace(new RegExp(`<meta\\b(?=[^>]*\\bdata-seo="${safeKey}")[^>]*>`, 'i'), '');
}

function baseGraph() {
  const organizationId = `${siteUrl}/#organization`;
  return [
    {
      '@type': 'Organization',
      '@id': organizationId,
      name: "Monty's Burger",
      url: `${siteUrl}/`,
      logo: `${siteUrl}/assets/brand/logo-primary.jpg`,
      sameAs: ['https://www.instagram.com/montysindia/'],
    },
    {
      '@type': 'Restaurant',
      '@id': `${siteUrl}/#restaurant`,
      name: "Monty's Burger",
      url: `${siteUrl}/`,
      description: 'A burger restaurant in Vadodara, Gujarat, with chicken and paneer smash burgers, in-house dips, and crinkle fries on its menu.',
      image: `${siteUrl}${config.shareImage}`,
      telephone: '+91 63520 13759',
      servesCuisine: 'Burgers',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Vadodara',
        addressRegion: 'Gujarat',
        addressCountry: 'IN',
      },
      sameAs: ['https://www.instagram.com/montysindia/'],
      hasMenu: `${siteUrl}/menu`,
      parentOrganization: { '@id': organizationId },
    },
  ];
}

function breadcrumbs(pathname, item) {
  if (pathname === '/') return null;
  const crumbs = [{ name: 'Home', item: `${siteUrl}/` }];
  if (pathname === '/menu') {
    crumbs.push({ name: 'Menu', item: `${siteUrl}/menu` });
  } else if (pathname.startsWith('/menu/')) {
    crumbs.push({ name: 'Menu', item: `${siteUrl}/menu` });
    if (item) crumbs.push({ name: item.name, item: urlFor(pathname) });
  } else {
    const names = {
      '/about': 'About',
      '/locations': 'Location',
      '/contact': 'Contact',
      '/faq': 'FAQs',
    };
    if (!names[pathname]) return null;
    crumbs.push({ name: names[pathname], item: urlFor(pathname) });
  }
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem', position: index + 1, name: crumb.name, item: crumb.item,
    })),
  };
}

function schemasFor(pathname, item, page) {
  if (page.robots.startsWith('noindex')) return null;
  const graph = baseGraph();
  const extra = [];
  if (pathname === '/menu') {
    extra.push({
      '@type': 'Menu',
      '@id': `${siteUrl}/menu#menu`,
      name: "Monty's Burger Menu",
      inLanguage: 'en-IN',
      hasMenuSection: menu.categories.map((category) => ({
        '@type': 'MenuSection',
        name: category.name,
        hasMenuItem: menu.items.filter((entry) => entry.category === category.id).map((entry) => ({
          '@type': 'MenuItem',
          name: entry.name,
          description: entry.description,
          image: `${siteUrl}${productImages[entry.id]}`,
          url: `${siteUrl}/menu/${entry.slug}`,
        })),
      })),
    });
  }
  if (item) {
    extra.push({
      '@type': 'Product',
      '@id': `${siteUrl}${pathname}#product`,
      name: item.name,
      description: item.description,
      image: `${siteUrl}${productImages[item.id]}`,
      category: menu.categories.find((category) => category.id === item.category)?.name,
      url: urlFor(pathname),
    });
  }
  if (pathname === '/faq') {
    extra.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((entry) => ({
        '@type': 'Question',
        name: entry.question,
        acceptedAnswer: { '@type': 'Answer', text: entry.answer },
      })),
    });
  }
  if (pathname === '/about') {
    extra.push({ '@type': 'AboutPage', name: page.title, mainEntity: { '@id': `${siteUrl}/#organization` } });
  } else if (pathname === '/contact') {
    extra.push({ '@type': 'ContactPage', name: page.title, mainEntity: { '@id': `${siteUrl}/#organization` } });
  } else if (pathname === '/locations') {
    extra.push({
      '@type': 'WebPage',
      name: page.title,
      about: {
        '@type': 'Place',
        name: "Monty's Burger, Vadodara",
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Vadodara',
          addressRegion: 'Gujarat',
          addressCountry: 'IN',
        },
      },
    });
  }
  const breadcrumb = breadcrumbs(pathname, item);
  if (breadcrumb) extra.push(breadcrumb);
  return { '@context': 'https://schema.org', '@graph': [...graph, ...extra] };
}

function fallbackContent(pathname, page, item) {
  let body = `<h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.summary)}</p>`;
  if (pathname === '/' || pathname === '/menu') {
    body += `<h2>Menu</h2><ul>${menu.items.map((entry) =>
      `<li><a href="/menu/${escapeHtml(entry.slug)}">${escapeHtml(entry.name)}</a> — ₹${entry.price}. ${escapeHtml(entry.description)}</li>`
    ).join('')}</ul><p><a href="/faq">Read frequently asked questions</a> or <a href="/contact">contact Monty's Burger</a>.</p>`;
  } else if (item) {
    const ingredients = item.ingredients?.length
      ? `<p>Listed ingredients: ${escapeHtml(item.ingredients.join(', '))}.</p>`
      : '';
    body += `<p>Listed menu price: ₹${item.price}.</p>${ingredients}<p>Contact the team to confirm current price, availability, and ordering details.</p><p><a href="/menu">Browse the full menu</a> · <a href="/contact">Contact Monty's Burger</a></p>`;
  } else if (pathname === '/faq') {
    body += `<dl>${faqs.map((entry) =>
      `<dt><strong>${escapeHtml(entry.question)}</strong></dt><dd>${escapeHtml(entry.answer)}</dd>`
    ).join('')}</dl>`;
  } else if (pathname === '/contact') {
    body += `<p><a href="https://wa.me/916352013759">Message Monty's Burger on WhatsApp</a> or <a href="https://www.instagram.com/montysindia/">visit Instagram</a>.</p>`;
  } else if (pathname === '/locations') {
    body += `<p><a href="https://wa.me/916352013759">Ask Monty's Burger for directions and current hours on WhatsApp</a>.</p>`;
  } else if (pathname === '/about') {
    body += `<p><a href="/menu">Explore the menu</a> · <a href="/locations">Location details</a></p>`;
  } else if (pathname === '/offers') {
    body += `<p><a href="/menu">Browse the menu</a> · <a href="/contact">Ask the team about current offers</a></p>`;
  }
  return `<noscript data-seo-fallback><main class="seo-fallback">${body}</main></noscript>`;
}

function makePage(pathname, page, item) {
  const canonical = page.robots.startsWith('index') ? urlFor(pathname) : null;
  let html = indexHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(page.title)}</title>`);
  html = setMeta(html, 'description', page.description);
  html = setMeta(html, 'robots', page.robots);
  html = setMeta(html, 'og:title', page.title, true);
  html = setMeta(html, 'og:description', page.description, true);
  html = setMeta(html, 'og:type', item ? 'product' : 'website', true);
  html = setMeta(html, 'og:site_name', "Monty's Burger", true);
  html = setMeta(html, 'og:image', `${siteUrl}${item ? productImages[item.id] : config.shareImage}`, true);
  html = setMeta(html, 'og:image:alt', item ? `Illustrative menu image of ${item.name}` : page.heading, true);
  html = setMeta(html, 'twitter:card', 'summary_large_image');
  html = setMeta(html, 'twitter:title', page.title);
  html = setMeta(html, 'twitter:description', page.description);
  html = setMeta(html, 'twitter:image', `${siteUrl}${item ? productImages[item.id] : config.shareImage}`);
  if (canonical) {
    html = replaceLink(html, 'canonical', `<link rel="canonical" href="${escapeHtml(canonical)}" data-seo="canonical" />`);
    html = setMeta(html, 'og:url', canonical, true);
  } else {
    html = html.replace(/<link\b(?=[^>]*\bdata-seo="canonical")[^>]*>/i, '');
    html = removeMeta(html, 'property:og:url');
  }
  html = removeMeta(html, 'property:product:price:amount');
  html = removeMeta(html, 'property:product:price:currency');

  const schema = schemasFor(pathname, item, page);
  if (schema) {
    const schemaMarkup = `<script id="seo-structured-data" type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`;
    html = html.replace(/<script\b(?=[^>]*\bid="seo-structured-data")[^>]*>[\s\S]*?<\/script>/i, schemaMarkup);
  } else {
    html = html.replace(/<script\b(?=[^>]*\bid="seo-structured-data")[^>]*>[\s\S]*?<\/script>/i, '');
  }

  const fallback = fallbackContent(pathname, page, item);
  const fallbackPattern = /<noscript\b(?=[^>]*\bdata-seo-fallback)[^>]*>[\s\S]*?<\/noscript>/i;
  html = fallbackPattern.test(html)
    ? html.replace(fallbackPattern, fallback)
    : html.replace('</body>', `  ${fallback}\n  </body>`);
  return html;
}

const staticRoutes = Object.entries(config.pages);
const sitemapPaths = staticRoutes
  .filter(([, page]) => page.robots.startsWith('index'))
  .map(([pathname]) => pathname);
for (const item of menu.items) sitemapPaths.push(`/menu/${item.slug}`);

const urls = [...new Set(sitemapPaths)].map((pathname) => `  <url><loc>${escapeHtml(urlFor(pathname))}</loc></url>`).join('\n');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
const robots = `User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;

await writeFile(path.join(root, 'public/sitemap.xml'), sitemap);
await writeFile(path.join(root, 'public/robots.txt'), robots);
await mkdir(path.join(root, 'dist'), { recursive: true });
await writeFile(path.join(root, 'dist/sitemap.xml'), sitemap);
await writeFile(path.join(root, 'dist/robots.txt'), robots);

for (const [pathname, page] of staticRoutes) {
  const destination = pathname === '/'
    ? path.join(root, 'dist/index.html')
    : path.join(root, 'dist', pathname.slice(1), 'index.html');
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, makePage(pathname, page));
}

for (const item of menu.items) {
  const pathname = `/menu/${item.slug}`;
  const page = {
    title: `${item.name} | Monty's Burger Vadodara`,
    description: `${item.description} View the ${item.name} menu details from Monty's Burger in Vadodara and contact the team to confirm current price and availability.`,
    robots: 'index,follow',
    heading: item.name,
    summary: `${item.name}: ${item.description} Listed at ₹${item.price}. Contact Monty's Burger in Vadodara to confirm current price and availability.`,
  };
  const destination = path.join(root, 'dist', pathname.slice(1), 'index.html');
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, makePage(pathname, page, item));
}

const notFound = {
  title: "Page not found | Monty's Burger",
  description: "The Monty's Burger page you requested could not be found.",
  robots: 'noindex,nofollow',
  heading: 'Page not found',
  summary: 'The requested page could not be found.',
};
await writeFile(path.join(root, 'dist/404.html'), makePage('/404', notFound));
console.log(`Generated SEO metadata for ${staticRoutes.length + menu.items.length} routes and a sitemap with ${sitemapPaths.length} URLs.`);