"""Run against a local production-mode server with a partially translated catalog.

python scripts/test-i18n-storefront.py http://localhost:3000
Requires published details in the selected language and a product with a missing or draft translation.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import quote, urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.lang = self.currency = None
        self.canonical = []
        self.links = []
        self.languages = {}
        self.heading = []
        self.in_heading = False

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == 'html':
            self.lang, self.currency = data.get('lang'), data.get('data-page-currency')
        if tag == 'h1':
            self.in_heading = True
        href = data.get('href')
        if tag == 'link' and data.get('rel') == 'canonical':
            self.canonical.append(href)
        if tag == 'link' and data.get('rel') == 'alternate':
            self.languages[data.get('hreflang')] = href
        if tag == 'a' and href:
            self.links.append(href)

    def handle_endtag(self, tag):
        if tag == 'h1':
            self.in_heading = False

    def handle_data(self, content):
        if self.in_heading:
            self.heading.append(content)


def run(base, expected_published, expected_withheld, locale='fr'):
    assert locale in ('fr', 'es'), f'Unsupported locale: {locale}'
    prefix = '/' + locale
    default_currency = 'EUR' if locale == 'fr' else 'USD'
    accept_language = 'fr-CA,fr' if locale == 'fr' else 'es-MX,es'
    host = urlsplit(base)
    assert host.hostname in ('127.0.0.1', 'localhost', '::1'), 'Use a local test server'
    def get(path):
        request = Request(base + quote(path, safe="/:?=&%+@,-._~"), headers={'User-Agent': 'Googlebot', 'Accept-Language': accept_language})
        try:
            with urlopen(request, timeout=45) as res:
                return res.status, res.read()
        except HTTPError as err:
            return err.code, b''

    status, xml = get('/sitemap.xml')
    assert status == 200
    assert get('/not-a-real-asset-i18n-test.jpg')[0] == 404
    root = ET.fromstring(xml)
    urls = [urlsplit(node.text) for node in root.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    assert urls, 'Empty sitemap'
    paths = {u.path or '/' for u in urls}
    origin = urlunsplit((urls[0].scheme, urls[0].netloc, '', '', '')).rstrip('/')
    for entry in root.findall('{*}url'):
        path = urlsplit(entry.findtext('{*}loc')).path or '/'
        logical = next((path[len(p):] or '/' for p in ('/fr', '/es')
                        if path == p or path.startswith(p + '/')), path)
        expected = {'en': logical, 'x-default': logical}
        for language in ('fr', 'es'):
            localized = '/' + language + logical.rstrip('/')
            if localized in paths:
                expected[language] = localized
        links = {link.get('hreflang'): urlsplit(link.get('href')).path or '/'
                 for link in entry.findall('{http://www.w3.org/1999/xhtml}link')}
        assert links == expected, ('Sitemap alternate mismatch', path, links, expected)
    for path in ('', '/about', '/contact', '/faq', '/news', '/quote', '/downloads/construction-ppe-rfq-template',
                 '/tools', '/tools/ai-quote', '/tools/compliance-checker', '/tools/footwear-size-allocation',
                 '/tools/glove-marking-decoder', '/tools/hard-hat-class-decoder', '/tools/ppe-calculator',
                 '/tools/ppe-logo-preview', '/tools/size-guide'):
        for lang_prefix in ('', '/fr', '/es'):
            assert (lang_prefix + path or '/') in paths, ('Missing static URL', lang_prefix, path)
    site_hosts = {host.hostname, urls[0].hostname, 'www.laifappe.com', 'laifappe.com'}
    sections = ('products', 'categories', 'blog', 'cases', 'solutions')
    hidden = {p for p in paths if any(p.startswith('/' + s + '/') for s in sections) and prefix + p not in paths}
    positive = {p for p in paths if p.startswith(prefix + '/')}
    for logical in expected_published:
        assert logical in paths and prefix + logical in positive, ('Missing published URL', logical)
    for logical in expected_withheld:
        assert logical in hidden and prefix + logical not in positive, ('Expected hidden translation', logical)
    hidden_products = sorted(p for p in hidden if p.startswith('/products/'))
    assert hidden_products and any(p.startswith(prefix + '/products/') for p in positive), f'Seed public English products with and without published {locale} translations'

    def inspect(path):
        status, body = get(path)
        if path.startswith(prefix + '/') and path[len(prefix):] in hidden:
            assert status == 404, (path, status)
            return []
        assert status == 200, (path, status)
        page = Page()
        page.feed(body.decode())
        lang = locale if path == prefix or path.startswith(prefix + '/') else 'en'
        assert (page.lang, page.currency) == (lang, default_currency if lang == locale else 'USD'), path
        assert [c.rstrip('/') for c in page.canonical] == [(origin + path).rstrip('/')], (path, page.canonical)
        if path in hidden:
            assert not page.languages.get(locale), path
        if path in hidden_products:
            query = '?search=' + quote(''.join(page.heading).strip(), safe='')
            for current_prefix in ('', prefix):
                st, search_body = get(current_prefix + '/products' + query)
                assert st == 200, (path, current_prefix, st)
                results = Page()
                results.feed(search_body.decode())
                assert (current_prefix + path in results.links) == (current_prefix == ''), (path, 'search visibility', current_prefix)
        if lang != locale:
            return []
        targets = set()
        for href in page.links:
            u = urlsplit(urljoin(base + path, href))
            if u.scheme not in ('http', 'https') or u.hostname not in site_hosts:
                continue
            assert not (u.path.startswith(prefix + '/') and u.path[len(prefix):] in hidden), (path, href)
            if path in (prefix, *(prefix + '/' + s for s in sections)):
                assert u.path not in hidden, (path, 'listing links to withheld English detail', u.path)
            targets.add(u.path + ('?' + u.query if u.query else ''))
        return [(target, path) for target in targets]

    core = {'/', '/about', '/categories', '/products', '/blog', '/cases', '/solutions', '/tools', '/contact', '/faq', '/privacy', '/terms'}
    probes = core | positive | {prefix, prefix + '/privacy', prefix + '/terms', prefix + '/cookies'} | hidden | {prefix + p for p in hidden}
    with ThreadPoolExecutor(max_workers=4) as pool:
        seen = dict(link for group in pool.map(inspect, sorted(probes)) for link in group)
        def linked(target):
            status, _ = get(target)
            assert status < 400, (seen[target], 'links to', target, status)
        list(pool.map(linked, sorted(set(seen) - probes)))
    print(f'[{locale}] Passed {len(probes)} page checks, {len(hidden)} withheld translations, and {len(seen)} unique internal link targets.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', nargs='?', default='http://localhost:3000')
    parser.add_argument('--locale', default='fr', choices=('fr', 'es'), help='Target non-default locale to verify')
    parser.add_argument('--published', action='append', default=[], help='English detail path with a published localized counterpart')
    parser.add_argument('--withheld', action='append', default=[], help='Public English detail path with a missing, draft or empty localized counterpart')
    args = parser.parse_args()
    run(args.base.rstrip('/'), args.published, args.withheld, args.locale)
