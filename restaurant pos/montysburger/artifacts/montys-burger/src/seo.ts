import { categories, imageFor, instagram, menuItems, phone, type MenuItem } from './data';
import faqContent from './faq-content.json';
import seoConfig from '../seo-pages.json';

type StaticSeoPage = {
  title: string;
  description: string;
  robots: string;
  heading: string;
  summary: string;
};

export type PageSeo = StaticSeoPage & {
  pathname: string;
  indexable: boolean;
  image: string;
  imageAlt: string;
  product?: MenuItem;
};

const pages = seoConfig.pages as Record<string, StaticSeoPage>;
const siteUrl = seoConfig.siteUrl.replace(/\/+$/, '');

function normalizedPath(pathname: string): string {
  const decoded = (() => {
    try { return decodeURIComponent(pathname); } catch { return pathname; }
  })();
  const clean = decoded.replace(/\/+$/, '');
  return clean || '/';
}

function productPage(pathname: string, item: MenuItem): PageSeo {
  return {
    pathname,
    title: `${item.name} | Monty's Burger Vadodara`,
    description: `${item.description} View the ${item.name} menu details from Monty's Burger in Vadodara and contact the team to confirm current price and availability.`,
    robots: 'index,follow',
    heading: item.name,
    summary: `${item.name}: ${item.description} Listed at ₹${item.price}. Contact Monty's Burger in Vadodara to confirm current price and availability.`,
    indexable: true,
    image: imageFor(item),
    imageAlt: `Illustrative menu image of ${item.name}`,
    product: item,
  };
}

export function resolvePageSeo(pathname: string): PageSeo {
  const path = normalizedPath(pathname);
  if (path.startsWith('/menu/')) {
    const slug = path.slice('/menu/'.length);
    const item = menuItems.find((entry) => entry.slug === slug);
    if (item) return productPage(path, item);
    return {
      pathname: path,
      title: "Menu item not found | Monty's Burger",
      description: "This Monty's Burger menu page could not be found.",
      robots: 'noindex,nofollow',
      heading: 'Menu item not found',
      summary: 'This menu item could not be found.',
      indexable: false,
      image: seoConfig.shareImage,
      imageAlt: "Monty's Burger menu",
    };
  }

  const page = pages[path];
  if (page) {
    return {
      ...page,
      pathname: path,
      indexable: page.robots.startsWith('index'),
      image: seoConfig.shareImage,
      imageAlt: path === '/' ? 'Illustrative double smash burger' : `${page.heading} — Monty's Burger`,
    };
  }

  if (path.startsWith('/order/')) {
    return {
      pathname: path,
      title: `Order tracking | Monty's Burger`,
      description: 'View the status page for this Monty’s Burger order.',
      robots: 'noindex,nofollow',
      heading: 'Order tracking',
      summary: 'Order status.',
      indexable: false,
      image: seoConfig.shareImage,
      imageAlt: "Monty's Burger",
    };
  }

  return {
    pathname: path,
    title: `Page not found | Monty's Burger`,
    description: "The Monty's Burger page you requested could not be found.",
    robots: 'noindex,nofollow',
    heading: 'Page not found',
    summary: 'The requested page could not be found.',
    indexable: false,
    image: seoConfig.shareImage,
    imageAlt: "Monty's Burger",
  };
}

type JsonLd = Record<string, unknown>;

function restaurantGraph(): JsonLd[] {
  const organizationId = `${siteUrl}/#organization`;
  return [
    {
      '@type': 'Organization',
      '@id': organizationId,
      name: "Monty's Burger",
      url: `${siteUrl}/`,
      logo: `${siteUrl}/assets/brand/logo-primary.jpg`,
      sameAs: [instagram],
    },
    {
      '@type': 'Restaurant',
      '@id': `${siteUrl}/#restaurant`,
      name: "Monty's Burger",
      url: `${siteUrl}/`,
      description: "A burger restaurant in Vadodara, Gujarat, with chicken and paneer smash burgers, in-house dips, and crinkle fries on its menu.",
      image: `${siteUrl}${seoConfig.shareImage}`,
      telephone: `+${phone}`,
      servesCuisine: 'Burgers',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Vadodara',
        addressRegion: 'Gujarat',
        addressCountry: 'IN',
      },
      sameAs: [instagram],
      hasMenu: `${siteUrl}/menu`,
      parentOrganization: { '@id': organizationId },
    },
  ];
}

function breadcrumbSchema(pathname: string): JsonLd | null {
  const segments = pathname.split('/').filter(Boolean);
  if (!segments.length) return null;
  const crumbs: Array<{ name: string; item: string }> = [{ name: 'Home', item: `${siteUrl}/` }];

  if (segments[0] === 'menu') {
    crumbs.push({ name: 'Menu', item: `${siteUrl}/menu` });
    if (segments[1]) {
      const item = menuItems.find((entry) => entry.slug === segments[1]);
      if (item) crumbs.push({ name: item.name, item: `${siteUrl}/menu/${item.slug}` });
    }
  } else {
    const labels: Record<string, string> = {
      about: 'About',
      locations: 'Location',
      contact: 'Contact',
      faq: 'FAQs',
      gallery: 'Gallery',
      offers: 'Offers',
    };
    const label = labels[segments[0]];
    if (!label) return null;
    crumbs.push({ name: label, item: `${siteUrl}${pathname}` });
  }

  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.item,
    })),
  };
}

export function structuredDataForPage(page: PageSeo): JsonLd | null {
  if (!page.indexable) return null;
  const graph = restaurantGraph();
  const path = page.pathname;
  const extra: JsonLd[] = [];

  if (path === '/menu') {
    extra.push({
      '@type': 'Menu',
      '@id': `${siteUrl}/menu#menu`,
      name: "Monty's Burger Menu",
      inLanguage: 'en-IN',
      hasMenuSection: categories.map((category) => ({
        '@type': 'MenuSection',
        name: category.name,
        hasMenuItem: menuItems.filter((item) => item.category === category.id).map((item) => ({
          '@type': 'MenuItem',
          name: item.name,
          description: item.description,
          image: `${siteUrl}${imageFor(item)}`,
          url: `${siteUrl}/menu/${item.slug}`,
        })),
      })),
    });
  }

  if (page.product) {
    const item = page.product;
    extra.push({
      '@type': 'Product',
      '@id': `${siteUrl}${path}#product`,
      name: item.name,
      description: item.description,
      image: `${siteUrl}${imageFor(item)}`,
      category: categories.find((category) => category.id === item.category)?.name,
      url: `${siteUrl}${path}`,
    });
  }

  if (path === '/faq') {
    extra.push({
      '@type': 'FAQPage',
      mainEntity: faqContent.map((entry) => ({
        '@type': 'Question',
        name: entry.question,
        acceptedAnswer: { '@type': 'Answer', text: entry.answer },
      })),
    });
  }

  if (path === '/about') {
    extra.push({ '@type': 'AboutPage', name: page.title, mainEntity: { '@id': `${siteUrl}/#organization` } });
  } else if (path === '/contact') {
    extra.push({ '@type': 'ContactPage', name: page.title, mainEntity: { '@id': `${siteUrl}/#organization` } });
  } else if (path === '/locations') {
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

  const breadcrumb = breadcrumbSchema(path);
  if (breadcrumb) extra.push(breadcrumb);
  return { '@context': 'https://schema.org', '@graph': [...graph, ...extra] };
}

function setMeta(name: string, content: string, property = false): void {
  const selector = `meta[data-seo="${property ? 'property' : 'name'}:${name}"]`;
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.dataset.seo = `${property ? 'property' : 'name'}:${name}`;
    element.setAttribute(property ? 'property' : 'name', name);
    document.head.appendChild(element);
  }
  element.content = content;
}

function removeSeoTag(selector: string): void {
  document.head.querySelector(selector)?.remove();
}

export function applyPageSeo(page: PageSeo): void {
  document.title = page.title;
  document.documentElement.lang = 'en-IN';
  setMeta('description', page.description);
  setMeta('robots', page.robots);
  setMeta('og:title', page.title, true);
  setMeta('og:description', page.description, true);
  setMeta('og:type', page.product ? 'product' : 'website', true);
  setMeta('og:site_name', "Monty's Burger", true);
  setMeta('og:image', `${siteUrl}${page.image}`, true);
  setMeta('og:image:alt', page.imageAlt, true);
  setMeta('twitter:card', 'summary_large_image');
  setMeta('twitter:title', page.title);
  setMeta('twitter:description', page.description);
  setMeta('twitter:image', `${siteUrl}${page.image}`);

  const canonicalHref = page.indexable ? `${siteUrl}${page.pathname === '/' ? '/' : page.pathname}` : '';
  if (canonicalHref) {
    let canonical = document.head.querySelector<HTMLLinkElement>('link[data-seo="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      canonical.dataset.seo = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalHref;
    setMeta('og:url', canonicalHref, true);
  } else {
    removeSeoTag('link[data-seo="canonical"]');
    removeSeoTag('meta[data-seo="property:og:url"]');
  }

  removeSeoTag('meta[data-seo="property:product:price:amount"]');
  removeSeoTag('meta[data-seo="property:product:price:currency"]');

  const schema = structuredDataForPage(page);
  let schemaElement = document.head.querySelector<HTMLScriptElement>('script#seo-structured-data');
  if (schema) {
    if (!schemaElement) {
      schemaElement = document.createElement('script');
      schemaElement.id = 'seo-structured-data';
      schemaElement.type = 'application/ld+json';
      document.head.appendChild(schemaElement);
    }
    schemaElement.textContent = JSON.stringify(schema).replace(/</g, '\\u003c');
  } else {
    schemaElement?.remove();
  }
}

export function getSiteUrl(): string {
  return siteUrl;
}