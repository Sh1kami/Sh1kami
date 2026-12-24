"""Offline checks for the profile-hosted portfolio; no external network."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import re
import hashlib
import unittest
import xml.etree.ElementTree as ET

SITE = Path(__file__).resolve().parents[1] / 'site'
CANONICAL = 'https://sh1kami.github.io/Sh1kami/'

class Markup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=[];self.links=[];self.resources=[];self.images=[];self.tags=[];self.slides=[]
        self.html_lang=None;self.canonical=None;self.og_url=None
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs);self.tags.append(tag)
        if 'id' in attrs:self.ids.append(attrs['id'])
        if tag=='html':self.html_lang=attrs.get('lang')
        if tag=='a':self.links.append(attrs['href'])
        if tag in ('script','img') and 'src' in attrs:self.resources.append(attrs['src'])
        if tag=='link' and 'href' in attrs:
            if attrs.get('rel')=='canonical':self.canonical=attrs['href']
            else:self.resources.append(attrs['href'])
        if tag=='meta' and attrs.get('property')=='og:url':self.og_url=attrs.get('content')
        if tag=='use':self.resources.append(attrs['href'])
        if tag=='img':self.images.append(attrs)
        if 'carousel-slide' in attrs.get('class','').split():self.slides.append(attrs.get('data-name'))

class StaticPortfolio(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html=(SITE/'index.html').read_text(encoding='utf-8');cls.page=Markup();cls.page.feed(cls.html)

    def test_local_assets_anchors_and_new_canonical(self):
        self.assertEqual(self.page.html_lang,'ru');self.assertEqual(len(self.page.ids),len(set(self.page.ids)))
        for resource in self.page.resources+self.page.links:
            if resource.startswith('#'):self.assertIn(resource.removeprefix('#'),self.page.ids)
            elif not urlsplit(resource).scheme:
                self.assertFalse(resource.startswith('/'));self.assertTrue((SITE/unquote(urlsplit(resource).path)).is_file(),resource)
        self.assertTrue(all('alt' in img and 'width' in img and 'height' in img for img in self.page.images))
        self.assertTrue((SITE/'.nojekyll').exists())
        self.assertEqual(self.page.canonical,CANONICAL);self.assertEqual(self.page.og_url,CANONICAL)
        locations=ET.parse(SITE/'sitemap.xml').findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')
        self.assertEqual([loc.text for loc in locations],[CANONICAL])
        self.assertIn('Закрой глаза и позволь каплям дождя вылечить твое сердце.',self.html)
        self.assertEqual(hashlib.sha256((SITE/'assets/profile-avatar.png').read_bytes()).hexdigest(),'b67e119b2822dacd8b26bc595ab7840d0f975bdd38798357ed3eef8540f2edd1')
        self.assertEqual(hashlib.sha256((SITE/'assets/profile-banner.png').read_bytes()).hexdigest(),'dc4285387267110bab487226424ef6ea8eb891f188e606f82ef85432710484ce')
        self.assertIn('data-art="separate"',self.html)
        self.assertNotIn('profile-art.jpeg',self.html)
        self.assertFalse((SITE/'assets/profile-art.jpeg').exists())

    def test_only_two_public_project_links_and_teaser(self):
        expected={'https://github.com/Sh1kami','https://t.me/Sh1kami','https://sh1kami.github.io/NEXORA/',
                  'https://github.com/Sh1kami/NEXORA','https://github.com/Sh1kami/VEXORA/releases',
                  'https://github.com/Sh1kami/VEXORA','https://github.com/Sh1kami?tab=repositories'}
        self.assertEqual({x for x in self.page.links if urlsplit(x).scheme},expected)
        self.assertFalse(any(urlsplit(x).scheme for x in self.page.resources))
        self.assertNotIn('target="_blank"',self.html)
        self.assertEqual(self.page.slides,['NEXORA','VEXORA','SakuraFlow'])
        self.assertIn('Но об этом мы поговорим позже…',self.html)
        self.assertEqual(len(re.findall(r'class="carousel-dot"',self.html)),3)

    def test_interests_verified_metadata_only_no_audio(self):
        for name in ('Minecraft','GTA V / Majestic RP','Warframe','Grouper','Nuages','Jóhann Jóhannsson','Grace Davidson &amp; Max Richter','Never Get Used To People','Enmity'):
            self.assertIn(name,self.html)
        self.assertEqual(self.html.count('class="track-title"'),6)
        self.assertTrue(set(self.page.tags).isdisjoint({'audio','video','iframe','embed','object'}))
        self.assertNotIn('music.youtube.com',self.html)

    def test_monochrome_except_scoped_sakura_and_small_bundle(self):
        css=(SITE/'styles.css').read_text(encoding='utf-8');space=(SITE/'space.js').read_text(encoding='utf-8')
        # Only the explicit owner-approved SakuraFlow variables can contain pink values.
        self.assertIn('.sakura-visual { --sakura-pink:#f2a8bf; --sakura-halo:rgba(242,168,191,.14);',css)
        self.assertEqual(css.count('#f2a8bf'),1);self.assertEqual(css.count('rgba(242,168,191,.14)'),1)
        css=css.replace('--sakura-pink:#f2a8bf; --sakura-halo:rgba(242,168,191,.14);','')
        sources=[css,self.html,space]+[f.read_text(encoding='utf-8') for f in (SITE/'assets').glob('*.svg')]
        for source in sources:
            for match in re.finditer(r'(?<![\w-])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![\w-])',source):
                color=match.group(1).lower()
                if len(color) in (3,4):self.assertEqual(color[0],color[1],color);self.assertEqual(color[1],color[2],color)
                else:self.assertEqual(color[:2],color[2:4],color);self.assertEqual(color[2:4],color[4:6],color)
            for match in re.finditer(r'rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)',source):
                self.assertEqual(match.group(1),match.group(2));self.assertEqual(match.group(2),match.group(3))
        self.assertIn('prefers-reduced-motion',css);self.assertIn('@keyframes photo-morph',css)
        self.assertIn('transform-style:preserve-3d',css);self.assertIn('translateZ(var(--wheel-radius))',css)
        art={'profile-avatar.png','profile-banner.png'}
        files=[f for f in SITE.rglob('*') if f.is_file()]
        self.assertLess(sum(f.stat().st_size for f in files if f.name not in art),285_000)
        self.assertLess(sum(f.stat().st_size for f in files),6_000_000)

if __name__=='__main__':unittest.main()
