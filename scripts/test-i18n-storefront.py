"""Run against a local production-mode server with a partially translated catalog.

python scripts/test-i18n-storefront.py http://localhost:3000
Requires published FR details and at least one English-only product (draft or missing).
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


def run(base, expected_published, expected_withheld):
    host = urlsplit(base)
    assert host.hostname in ('127.0.0.1', 'localhost', '::1'), 'Use a local test server'
    def get(path):
        request = Request(base + quote(path, safe="/:?=&%+@,-._~"), headers={'User-Agent': 'Googlebot', 'Accept-Language': 'fr-CA,fr'})
        try:
            with urlopen(request, timeout=45) as res:
                return res.status, res.read()
        except HTTPError as err:
            return err.code, b''

    status, xml = get('/sitemap.xml')
    assert status == 200
    assert get('/not-a-real-asset-i18n-test.jpg')[0] == 404
    urls = [urlsplit(node.text) for node in ET.fromstring(xml).iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    assert urls, 'Empty sitemap'
    paths = {u.path or '/' for u in urls}
    origin = urlunsplit((urls[0].scheme, urls[0].netloc, '', '', '')).rstrip('/')
    site_hosts = {host.hostname, urls[0].hostname, 'www.laifappe.com', 'laifappe.com'}
    sections = ('products', 'categories', 'blog', 'cases', 'solutions')
    hidden = {p for p in paths if any(p.startswith('/' + s + '/') for s in sections) and '/fr' + p not in paths}
    positive = {p for p in paths if p.startswith('/fr/')}
    for logical in expected_published:
        assert logical in paths and '/fr' + logical in positive, ('Missing published URL', logical)
    for logical in expected_withheld:
        assert logical in hidden and '/fr' + logical not in positive, ('Expected hidden translation', logical)
    hidden_products = sorted(p for p in hidden if p.startswith('/products/'))
    assert hidden_products and any(p.startswith('/fr/products/') for p in positive), 'Seed public English products with and without published French translations'

    def inspect(path):
        status, body = get(path)
        if path.startswith('/fr/') and path[3:] in hidden:
            assert status == 404, (path, status)
            return []
        assert status == 200, (path, status)
        page = Page()
        page.feed(body.decode())
        lang = 'fr' if path == '/fr' or path.startswith('/fr/') else 'en'
        assert (page.lang, page.currency) == (lang, 'EUR' if lang == 'fr' else 'USD'), path
        assert [c.rstrip('/') for c in page.canonical] == [(origin + path).rstrip('/')], (path, page.canonical)
        if path in hidden:
            assert not page.languages.get('fr'), path
        if path in hidden_products:
            query = '?search=' + quote(''.join(page.heading).strip(), safe='')
            for prefix in ('', '/fr'):
                st, search_body = get(prefix + '/products' + query)
                assert st == 200, (path, prefix, st)
                results = Page()
                results.feed(search_body.decode())
                assert (prefix + path in results.links) == (prefix == ''), (path, 'search visibility', prefix)
        if lang != 'fr':
            return []
        targets = set()
        for href in page.links:
            u = urlsplit(urljoin(base + path, href))
            if u.scheme not in ('http', 'https') or u.hostname not in site_hosts:
                continue
            assert not (u.path.startswith('/fr/') and u.path[3:] in hidden), (path, href)
            if path in ('/fr', *('/fr/' + s for s in sections)):
                assert u.path not in hidden, (path, 'listing links to withheld English detail', u.path)
            targets.add(u.path + ('?' + u.query if u.query else ''))
        return [(target, path) for target in targets]

    core = {'/', '/about', '/categories', '/products', '/blog', '/cases', '/solutions', '/tools', '/contact', '/faq', '/privacy', '/terms'}
    probes = core | positive | {'/fr'} | hidden | {'/fr' + p for p in hidden}
    with ThreadPoolExecutor(max_workers=4) as pool:
        seen = dict(link for group in pool.map(inspect, sorted(probes)) for link in group)
        def linked(target):
            status, _ = get(target)
            assert status < 400, (seen[target], 'links to', target, status)
        list(pool.map(linked, sorted(set(seen) - probes)))
    print(f'Passed {len(probes)} page checks, {len(hidden)} withheld translations, and {len(seen)} unique internal link targets.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', nargs='?', default='http://localhost:3000')
    parser.add_argument('--published', action='append', default=[], help='English detail path with a published French counterpart')
    parser.add_argument('--withheld', action='append', default=[], help='Public English detail path with a missing, draft or empty French counterpart')
    args = parser.parse_args()
    run(args.base.rstrip('/'), args.published, args.withheld)
