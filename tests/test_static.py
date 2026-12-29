"""Offline checks for the profile-hosted portfolio; no external network."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import re
import hashlib
import gzip
import unittest
import xml.etree.ElementTree as ET
from PIL import Image

SOURCE = Path(__file__).resolve().parents[1] / 'site'
SITE = SOURCE / 'dist'
BASE = '/Sh1kami/'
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
        if tag=='source' and 'srcset' in attrs:self.resources.extend(x.strip().split()[0] for x in attrs['srcset'].split(','))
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
                path=unquote(urlsplit(resource).path)
                if path.startswith('/'):
                    self.assertTrue(path.startswith(BASE),resource)
                    path=path.removeprefix(BASE)
                self.assertTrue((SITE/path).is_file(),resource)
        self.assertTrue(all('alt' in img and 'width' in img and 'height' in img for img in self.page.images))
        self.assertTrue((SITE/'.nojekyll').exists())
        self.assertEqual(self.page.canonical,CANONICAL);self.assertEqual(self.page.og_url,CANONICAL)
        locations=ET.parse(SITE/'sitemap.xml').findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')
        self.assertEqual([loc.text for loc in locations],[CANONICAL])
        self.assertIn('Закрой глаза и позволь каплям дождя вылечить твое сердце.',self.html)
        for name,expected,dimensions in (
            ('profile-avatar','b67e119b2822dacd8b26bc595ab7840d0f975bdd38798357ed3eef8540f2edd1',(1254,1254)),
            ('profile-banner','dc4285387267110bab487226424ef6ea8eb891f188e606f82ef85432710484ce',(1983,793)),
        ):
            png=SITE/'assets'/(name+'.png');webp=SITE/'assets'/(name+'.webp')
            self.assertEqual(hashlib.sha256(png.read_bytes()).hexdigest(),expected)
            self.assertEqual(png.read_bytes(),(SOURCE/'public/assets'/png.name).read_bytes())
            with Image.open(png) as a,Image.open(webp) as b:
                self.assertEqual(a.size,dimensions)
                self.assertEqual(b.size,dimensions)
                self.assertEqual(a.convert('RGBA').tobytes(),b.convert('RGBA').tobytes())
            self.assertLess(webp.stat().st_size,png.stat().st_size*.6)
            self.assertIn(BASE+'assets/'+webp.name,self.html)
        self.assertIn('data-art="separate"',self.html)
        self.assertEqual(self.html.count('<picture'),2)
        self.assertNotIn('profile-art.jpeg',self.html)
        self.assertFalse((SITE/'assets/profile-art.jpeg').exists())

    def test_prerendered_react_and_reference_scene(self):
        for identity in ('app','main','home','project-carousel','interests','about','contact','spacefield'):
            self.assertIn(identity,self.page.ids)
        self.assertIn('data-art="separate"',self.html)
        self.assertEqual(self.page.tags.count('canvas'),1)
        for removed in ('portrait-trace','hud-core','hud-module','trace-module','portrait-scan'):
            self.assertNotIn(removed,self.html)
        self.assertIn('drawAmbientPortrait',(SOURCE/'space.js').read_text())
        self.assertNotIn('data-tilt=""',re.search(r'<article class="project-card glass"[^>]*>',self.html).group(0))
        for old in ('artifact-ring','artifact-cube','artifact-sphere','orbit-field','carousel-ring','carousel-satellite'):
            self.assertNotIn('class="'+old,self.html)
        for asset in ('glass-ring.svg','glass-cube.svg','glass-sphere.svg'):
            self.assertFalse((SITE/'assets'/asset).exists())

    def test_public_project_links_and_private_teaser(self):
        expected={'https://github.com/Sh1kami','https://t.me/Sh1kami','https://sh1kami.github.io/NEXORA/',
                  'https://github.com/Sh1kami/NEXORA','https://github.com/Sh1kami/VEXORA/releases',
                  'https://github.com/Sh1kami/VEXORA','https://github.com/Sh1kami?tab=repositories',
                  'https://github.com/Sh1kami/Lumi','https://github.com/Sh1kami/Yume-Browser','https://github.com/Sh1kami/Miora',
                  'https://sh1kami.github.io/Lumi/','https://sh1kami.github.io/Yume-Browser/','https://sh1kami.github.io/Miora/'}
        expected.update({'https://music.youtube.com/watch?v=xGGtN5XMOiI','https://music.youtube.com/watch?v=Fds3Z7TBjlQ','https://music.youtube.com/watch?v=KzaqrQuwr1k','https://music.youtube.com/watch?v=PjJQD7m1IEg','https://music.youtube.com/watch?v=ZEfTNcM-HY0','https://music.youtube.com/watch?v=ZsUOr3Anubw'})
        self.assertEqual({x for x in self.page.links if urlsplit(x).scheme},expected)
        self.assertFalse(any(urlsplit(x).scheme for x in self.page.resources))
        self.assertEqual(self.html.count('target="_blank"'),7)
        self.assertEqual(self.html.count('rel="noopener noreferrer"'),7)
        self.assertEqual(self.page.slides,['NEXORA','VEXORA','SakuraFlow'])
        self.assertIn('Но об этом мы поговорим позже…',self.html)
        self.assertEqual(self.html.count('data-preview-project='),3)
        artwork={'project-lumi.webp':('e73bd17a4adaab854f9fe0fae2c5fb8b50229098ec8ec2fd3b529f2679c7c43d', 768, 512),'project-yume.webp':('8109125f48a577245891abb256e229b223fdc8fb20bd86b36e1db3eb6387cfd2', 768, 432),'project-miora.webp':('337b6c57d76284c424382d614031b2cfb1dcf0d24eede024de0effcf7f8e34b5', 768, 768)}
        for name,(digest,width,height) in artwork.items():
            expected=SOURCE/'public/assets'/name; rendered=SITE/'assets'/name
            self.assertEqual(hashlib.sha256(expected.read_bytes()).hexdigest(),digest)
            self.assertEqual(expected.read_bytes(),rendered.read_bytes())
            with Image.open(rendered) as im:self.assertEqual(im.size,(width,height))
            self.assertLess(rendered.stat().st_size,240_000)
            self.assertIn(BASE+'assets/'+name,self.html)
        for name in ('Lumi','Yume Browser','Miora'):
            self.assertIn(name,self.html)
        self.assertEqual(len(re.findall(r'class="carousel-dot"',self.html)),3)

    def test_interests_native_links_no_eager_or_copied_media(self):
        for name in ('Minecraft','GTA V / Majestic RP','Warframe','Aether','Catharsis','Nuages','Jóhann Jóhannsson','Grace Davidson &amp; Max Richter','Never Get Used To People','Song / Echo'):
            self.assertIn(name,self.html)
        self.assertEqual(self.html.count('class="track-title"'),6)
        self.assertTrue(set(self.page.tags).isdisjoint({'audio','video','iframe','embed','object'}))
        self.assertEqual(self.html.count('class="track-link"'),6)
        self.assertNotIn('data-bandcamp-id=',self.html)
        self.assertNotIn('music-player-inline',self.html)
        self.assertIn('data-player-status',self.html)
        self.assertEqual(self.html.count('data-youtube-id='),6)
        self.assertNotIn('music-player-dialog',self.html)
        self.assertNotIn('open.spotify.com',self.html)
        self.assertNotIn('youtube-nocookie.com',self.html)
        self.assertNotIn('bandcamp.com/EmbeddedPlayer/',self.html)
        self.assertFalse(any(p.suffix.lower() in {'.mp3','.wav','.ogg','.m4a','.aac','.flac','.webm','.mp4'} for p in (SITE/'assets').rglob('*') if p.is_file()))

    def test_monochrome_except_scoped_sakura_and_small_bundle(self):
        css=(SOURCE/'styles.css').read_text(encoding='utf-8')+(SOURCE/'src/interactions.css').read_text(encoding='utf-8');space=(SOURCE/'space.js').read_text(encoding='utf-8')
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
        # React/Vite runtime is local and prerendered, not a CDN or server.
        # Budget the executable client bundle separately from the exact user
        # supplied image assets, which must not be lossy recompressed.
        executable=[f for f in (SITE/'assets').iterdir() if f.suffix in {'.js','.css'}]
        self.assertTrue(executable)
        total=sum(f.stat().st_size for f in executable)
        compressed=sum(len(gzip.compress(f.read_bytes(),mtime=0)) for f in executable)
        self.assertLess(total,410_000)
        self.assertLess(compressed,120_000)
        # Prerendered static scene never hydrates the entire React tree.
        # The current tiny entry executes before optional decor/island imports.
        primary=[f for f in executable if f.name.startswith('index-') and f.suffix=='.js']
        self.assertEqual(len(primary),1)
        self.assertLess(primary[0].stat().st_size,30_000)
        self.assertLess(len(gzip.compress(primary[0].read_bytes(),mtime=0)),12_000)
        self.assertNotIn('.jsx',self.html)
        self.assertFalse((SITE/'package.json').exists())
        self.assertTrue(any(x.startswith(BASE+'assets/') and x.endswith('.js') for x in self.page.resources))
        print(f'Built client JS/CSS: {total} bytes, {compressed} bytes gzip')

if __name__=='__main__':unittest.main()
