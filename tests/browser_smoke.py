"""Real-browser exercise, served as a local Pages-style subpath. No external clicks."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from os import environ
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=Path(environ['PORTFOLIO_SCREENSHOTS']) if 'PORTFOLIO_SCREENSHOTS' in environ else None

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        if not urlsplit(self.path).path.startswith('/Sh1kami/'):
            self.send_error(404);return
        self.path=self.path.removeprefix('/Sh1kami')
        super().do_GET()

def shot(page,name):
    if OUT:
        OUT.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(OUT/f'{name}.png'),animations='allow')

def open_page(browser,url,**kwargs):
    page=browser.new_page(device_scale_factor=1,**kwargs);errors=[];failed=[];requests=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.on('response',lambda response:failed.append(response.url) if response.status>=400 else None)
    page.on('requestfailed',lambda request:failed.append(request.url))
    page.on('request',lambda request:requests.append(request.url))
    page.goto(url,wait_until='networkidle')
    assert page.locator('h1').inner_text()=='Shikami.'
    assert page.locator('.hero-subtitle').inner_text()=='Закрой глаза и позволь каплям дождя вылечить твое сердце.'
    assert page.locator('.profile-banner-image').evaluate('(el)=>el.complete && el.naturalWidth===1983 && el.naturalHeight===793')
    assert page.locator('.avatar').evaluate('(el)=>el.complete && el.naturalWidth===1254 && el.naturalHeight===1254')
    assert page.locator('.profile-banner-image').evaluate("(el)=>el.currentSrc.endsWith('profile-banner.webp')")
    assert page.locator('.avatar').evaluate("(el)=>el.currentSrc.endsWith('profile-avatar.webp')")
    assert not any(urlsplit(request).path.endswith(('profile-banner.png','profile-avatar.png')) for request in requests),requests
    assert page.locator('.carousel-slide').count()==3
    assert page.locator('.artifact,.orbit-field,.carousel-ring,.carousel-satellite,.project-card[data-tilt],.hud-module,.trace-module,.portrait-scan,#portrait-trace,#hud-core').count()==0
    assert page.locator('canvas').count()==1
    assert page.locator('.interest-card').count()==3
    assert page.locator('.music-list li').count()==6
    assert page.locator('.teaser-slide a').count()==0
    result=page,errors,failed,requests;check(result);return result

def check(result):
    page,errors,failed,requests=result
    assert not errors and not failed,(errors,failed)
    assert all(urlsplit(x).hostname=='127.0.0.1' for x in requests),requests
    assert not any('islands-client-' in urlsplit(x).path for x in requests), 'static page loaded React island runtime'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')

def active(page,index):
    page.wait_for_function(f'document.querySelector("#project-carousel").dataset.active === "{index}"',timeout=4500)
    assert page.locator('.carousel-slide article[aria-hidden="false"]').count()==1
    assert page.locator('.carousel-slide').nth(index).locator('article').get_attribute('aria-hidden')=='false'
    for i in range(3):
        assert page.locator('.carousel-slide').nth(i).locator('article').evaluate('(el)=>el.inert')==(i!=index)
    assert page.locator(f'.carousel-dot[data-to="{index}"]').get_attribute('aria-current')=='true'
    assert page.locator('.carousel-side-select:not([hidden])').count()==2

def show_orbit(page):
    page.locator('.scroll-link').click();page.wait_for_function("location.hash === '#projects'")
    page.wait_for_function("document.querySelector('#project-carousel').classList.contains('carousel-in-view')",timeout=6000)
    page.evaluate("window.scrollTo({top:scrollY+document.querySelector('#project-carousel').getBoundingClientRect().top-100,behavior:'instant'})")
    page.wait_for_function("getComputedStyle(document.querySelector('.carousel-slide.is-active')).opacity === '1'",timeout=9000)
    page.wait_for_timeout(300)
    # Reposition after native smooth-anchor scrolling has completed; keep the compact header clear.
    page.evaluate("window.scrollTo({top:scrollY+document.querySelector('#project-carousel').getBoundingClientRect().top-105,behavior:'instant'})")
    page.wait_for_function("Math.abs(document.querySelector('#project-carousel').getBoundingClientRect().top-105)<12",timeout=5000)

def show_interests(page):
    page.locator('.nav-links a[href="#interests"]').click();page.wait_for_function("location.hash === '#interests'")
    page.wait_for_function("document.querySelector('.interests-section').classList.contains('interests-visible')",timeout=6000)
    page.wait_for_function("getComputedStyle(document.querySelector('.interest-card')).opacity === '1'",timeout=9000)
    page.wait_for_timeout(300)

def swipe(page):
    # Real Chromium touch events, not dispatching a synthetic application event.
    client=page.context.new_cdp_session(page)
    box=page.locator('.carousel-viewport').bounding_box();assert box
    y=max(100,min(page.viewport_size['height']-65,box['y']+125));start=box['x']+box['width']*.78;end=box['x']+box['width']*.20
    client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':start,'y':y}]})
    for i in range(1,9):
        client.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':start+(end-start)*i/8,'y':y}]})
        page.wait_for_timeout(24)
    client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    client.detach()

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT/'site'/'dist')));Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/Sh1kami/'
    try:
        with sync_playwright() as p:
            args={'args':['--disable-dev-shm-usage']}
            if environ.get('CHROMIUM_EXECUTABLE'):args['executable_path']=environ['CHROMIUM_EXECUTABLE']
            browser=p.chromium.launch(**args)
            result=open_page(browser,url,viewport={'width':1440,'height':900});page=result[0]
            page.wait_for_function("Number(document.querySelector('#spacefield').dataset.frames)>=12 || document.querySelector('#spacefield').dataset.frozen==='true'",timeout=18000)
            frames=int(page.locator('#spacefield').get_attribute('data-frames') or '0')
            transform=page.locator('.avatar-inlay').evaluate('(el)=>getComputedStyle(el).transform')
            page.wait_for_function("document.querySelector('#spacefield').dataset.ambientPortrait==='ready' && Number(document.querySelector('#spacefield').dataset.ambientGlyphs)>20",timeout=12000)
            page.wait_for_function(f"Number(document.querySelector('#spacefield').dataset.frames)>{frames} || document.querySelector('#spacefield').dataset.frozen==='true'",timeout=18000)
            if page.locator('#spacefield').get_attribute('data-frozen')!='true':
                assert page.locator('.avatar-inlay').evaluate('(el)=>getComputedStyle(el).transform')!=transform
            else:
                assert page.locator('#spacefield').get_attribute('data-running')=='false'
            assert page.locator('.avatar').evaluate('(el)=>getComputedStyle(el).transform')=='none'
            assert 'portrait-photo-mask' in page.locator('.avatar-crop').evaluate('(el)=>getComputedStyle(el).clipPath')
            assert page.locator('#spacefield').evaluate('(el)=>el.width*el.height<=2002000')
            page.keyboard.press('Tab');assert page.evaluate('document.activeElement.classList.contains("skip-link")')
            page.keyboard.press('Tab');assert page.evaluate('document.activeElement.classList.contains("nav-brand")')
            page.evaluate('document.activeElement.blur()');shot(page,'desktop-hero')
            page.mouse.move(1200,420);page.wait_for_timeout(550)
            assert float(page.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--mx")'))>.10
            show_orbit(page);active(page,0)
            cards=page.locator('.carousel-slide').evaluate_all('(els)=>els.map(el=>[getComputedStyle(el).transform,el.getBoundingClientRect().width])')
            assert all('matrix3d' in card[0] for card in cards) and cards[0][1]>cards[1][1]
            shot(page,'desktop-carousel')
            page.locator('.orbit-next').click();active(page,1);page.wait_for_timeout(1000);shot(page,'desktop-vexora')
            page.locator('.orbit-next').click();active(page,2);page.wait_for_timeout(1000)
            assert page.locator('.sakura-flower').evaluate('(el)=>getComputedStyle(el).animationPlayState')==('paused' if page.locator('html').get_attribute('data-fx-quality')=='static' else 'running')
            shot(page,'desktop-sakura')
            page.locator('.orbit-prev').click();active(page,1)
            page.locator('.carousel-dot[data-to="0"]').click();active(page,0)
            page.locator('#project-carousel').focus();page.keyboard.press('ArrowLeft');active(page,2)
            page.keyboard.press('Home');active(page,0);page.keyboard.press('End');active(page,2)
            page.locator('.carousel-dot[data-to="0"]').click();active(page,0)
            page.evaluate("window.scrollTo({top:scrollY+document.querySelector('#project-carousel').getBoundingClientRect().top-100,behavior:'instant'})")
            box=page.locator('.carousel-viewport').bounding_box();page.mouse.move(box['x']+box['width']*.55,box['y']+120)
            previous=page.evaluate('scrollY');page.mouse.wheel(0,190);page.wait_for_timeout(500)
            assert page.evaluate('scrollY')>previous;active(page,0)
            page.evaluate("window.scrollTo({top:scrollY+document.querySelector('#project-carousel').getBoundingClientRect().top-100,behavior:'instant'})")
            box=page.locator('.carousel-viewport').bounding_box();page.mouse.move(box['x']+box['width']*.55,box['y']+120);page.mouse.wheel(140,0);active(page,1)
            show_interests(page);shot(page,'desktop-interests')
            page.evaluate("window.scrollTo({top:scrollY+document.querySelector('.music-panel').getBoundingClientRect().top-110,behavior:'instant'})");page.wait_for_timeout(650);shot(page,'desktop-music')
            page.locator('.fx-toggle').click();assert page.locator('html').get_attribute('data-fx')=='off'
            assert page.locator('#spacefield').get_attribute('data-running')=='false'
            assert page.locator('.avatar-inlay').evaluate('(el)=>getComputedStyle(el).animationName')=='none'
            assert page.locator('.trace-module,.hud-module').count()==0
            page.reload(wait_until='networkidle');assert page.locator('html').get_attribute('data-fx')=='off'
            page.locator('.fx-toggle').click();assert page.locator('html').get_attribute('data-fx')=='on'
            check(result);page.close();print('PASS desktop: single Canvas wave motion, cached ambient ASCII portrait, no box widgets, keyboard, native/horizontal wheel, 3D orbit, teaser, interests, FX persistence')

            for name,size in [('mobile',(390,844)),('narrow-mobile',(320,710)),('wide',(2560,1080)),('ultrawide',(3440,1440))]:
                mobile='mobile' in name;result=open_page(browser,url,viewport={'width':size[0],'height':size[1]},is_mobile=mobile,has_touch=mobile);page=result[0]
                page.wait_for_function("Number(document.querySelector('#spacefield').dataset.frames)>=12||document.querySelector('#spacefield').dataset.frozen==='true'",timeout=20000);assert page.locator('#spacefield').evaluate('(el)=>el.width*el.height<=2002000')
                shot(page,f'{name}-hero');show_orbit(page);active(page,0);shot(page,f'{name}-carousel')
                if mobile:
                    assert page.evaluate('matchMedia("(pointer: coarse)").matches')
                    boxes=page.locator('.site-header a,.site-header button').evaluate_all('(els)=>els.filter(el=>el.getBoundingClientRect().width>0).map(el=>[el.getBoundingClientRect().left,el.getBoundingClientRect().right])')
                    assert all(0<=x[0] and x[1]<=size[0]+1 for x in boxes),boxes
                    arrows=page.locator('.orbit-next').bounding_box();assert 0<arrows['y']<size[1]-25,arrows
                    swipe(page);active(page,1)
                else:page.locator('.orbit-next').click();active(page,1)
                page.locator('.orbit-next').click();active(page,2);page.wait_for_timeout(850);shot(page,f'{name}-sakura')
                show_interests(page);shot(page,f'{name}-interests');check(result);page.close();print(f'PASS {name}: {size[0]}×{size[1]}, responsive orbit, interests, no overflow/errors'+(', touch swipe' if mobile else ''))
            result=open_page(browser,url,viewport={'width':1440,'height':900},reduced_motion='reduce');page=result[0]
            assert page.locator('html').get_attribute('data-fx')=='off'
            assert page.locator('.fx-toggle').is_disabled();assert page.locator('#spacefield').get_attribute('data-running')=='false'
            assert page.locator('.avatar-inlay').evaluate('(el)=>getComputedStyle(el).animationName')=='none'
            assert page.locator('.trace-module,.hud-module').count()==0
            assert page.evaluate('getComputedStyle(document.documentElement).scrollBehavior')=='auto'
            show_orbit(page);page.locator('.orbit-next').click();active(page,1);page.locator('.orbit-next').click();active(page,2)
            assert page.locator('.sakura-flower').evaluate('(el)=>getComputedStyle(el).animationName')=='none'
            assert page.locator('.sakura-fleck').first.evaluate('(el)=>getComputedStyle(el).display')=='none'
            check(result);page.close();print('PASS reduced motion: no Canvas/portrait/petal motion, accessible carousel still works')
            result=open_page(browser,url,viewport={'width':390,'height':844},java_script_enabled=False,is_mobile=True,has_touch=True);page=result[0]
            assert page.locator('.carousel-enhanced').count()==0 and page.locator('.carousel-slide').count()==3
            assert page.locator('.carousel-controls').is_hidden();assert page.locator('.spacefield').is_hidden()
            assert page.locator('.carousel-side-select:not([hidden])').count()==0
            assert page.locator('.carousel-slide').last.evaluate('(el)=>getComputedStyle(el).opacity')=='1'
            assert page.locator('.carousel-slide .project-card a').count()==4
            assert page.locator('.preview-project-card').count()==3
            assert page.locator('.preview-project-card a').evaluate_all('(els)=>els.map(el=>el.href)')==['https://sh1kami.github.io/Lumi/','https://github.com/Sh1kami/Lumi','https://sh1kami.github.io/Yume-Browser/','https://github.com/Sh1kami/Yume-Browser','https://sh1kami.github.io/Miora/','https://github.com/Sh1kami/Miora']
            assert page.locator('.preview-project-card').first.is_visible()
            for art in page.locator('.preview-project-art').all():
                art.scroll_into_view_if_needed()
                art.evaluate('(el)=>el.decode()')
                assert art.evaluate('(el)=>el.complete&&el.naturalWidth>0&&el.naturalHeight>0')
            # The lazy-art checks above scroll away from the hero. A native tap
            # must bring the actual anchor into view rather than tap stale/offscreen coordinates.
            anchor=page.locator('.scroll-link')
            assert anchor.get_attribute('href')=='#projects' and page.evaluate('location.hash')==''
            anchor.scroll_into_view_if_needed()
            anchor.tap()
            page.wait_for_url(lambda url: urlsplit(url).fragment=='projects',timeout=5000)
            assert page.evaluate('location.hash')=='#projects';check(result);page.close();browser.close();print('PASS no JavaScript: complete static project/interest content, working native links')
    finally:server.shutdown()

if __name__=='__main__':main()
