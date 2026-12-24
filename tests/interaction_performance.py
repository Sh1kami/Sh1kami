"""Smoke the built Pages artifact with mouse capture, stable hover, adaptive FX
and a throttled CPU. Local synthetic browser only; no external clicks/audio."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from os import environ
from time import monotonic
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/'site'/'dist'
OUT=Path(environ['PORTFOLIO_SCREENSHOTS']) if environ.get('PORTFOLIO_SCREENSHOTS') else None
BASE='/Sh1kami/'

class PagesHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        if not urlsplit(self.path).path.startswith(BASE):
            self.send_error(404);return
        self.path=self.path.removeprefix('/Sh1kami')
        return super().do_GET()

def screenshot(page,name):
    if OUT:
        OUT.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(OUT/f'{name}.png'))

def setup(browser,url,throttle=None,**kwargs):
    viewport=kwargs.pop('viewport',{'width':1440,'height':900})
    page=browser.new_page(viewport=viewport,device_scale_factor=1,**kwargs)
    logs=[];requests=[]
    page.on('pageerror',lambda error:logs.append(str(error)))
    page.on('console',lambda msg:logs.append(msg.text) if msg.type=='error' else None)
    page.on('response',lambda response:logs.append(response.url) if response.status>=400 else None)
    page.on('requestfailed',lambda request:logs.append(request.url))
    page.on('request',lambda request:requests.append(request.url))
    page.route('**/*',lambda route:route.continue_() if urlsplit(route.request.url).hostname=='127.0.0.1' else route.abort())
    cdp=page.context.new_cdp_session(page)
    if throttle:cdp.send('Emulation.setCPUThrottlingRate',{'rate':throttle})
    start=monotonic()
    page.goto(url,wait_until='domcontentloaded',timeout=45000)
    page.wait_for_selector('#project-carousel.carousel-enhanced',timeout=45000)
    elapsed=monotonic()-start
    assert elapsed<45,(elapsed,'progressive controls stalled')
    return page,logs,requests,cdp,elapsed

def verify(page,logs,requests):
    assert not logs,logs
    assert all(urlsplit(url).hostname=='127.0.0.1' for url in requests),requests
    assert not any('islands-client-' in urlsplit(url).path for url in requests),'unused React runtime requested'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')

def activate(page,index):
    page.wait_for_function(f'document.querySelector("#project-carousel").dataset.active==="{index}"',timeout=8000)
    assert page.locator('.carousel-slide.is-active').count()==1
    assert page.locator('.carousel-slide').nth(index).locator('article').evaluate('(el)=>!el.inert')
    assert page.locator('.carousel-slide article[aria-hidden="false"]').count()==1
    assert page.locator('.carousel-slide article[aria-hidden="true"]').count()==2
    assert page.locator('.carousel-side-select:not([hidden])').count()==2
    assert page.locator('.carousel-slide.is-active .carousel-side-select').is_hidden()
    assert page.locator(f'.carousel-dot[data-to="{index}"]').get_attribute('aria-current')=='true'

def settle(page):
    # Wait for production CSS transition to complete, including a low-end CPU.
    page.wait_for_timeout(1200)
    page.evaluate("scrollTo({top:scrollY+document.querySelector('#project-carousel').getBoundingClientRect().top-108,behavior:'instant'})")
    page.wait_for_timeout(180)

def show_carousel(page):
    page.evaluate("scrollTo({top:scrollY+document.querySelector('#project-carousel').getBoundingClientRect().top-108,behavior:'instant'})")
    page.wait_for_function("document.querySelector('#project-carousel').classList.contains('carousel-in-view')",timeout=12000)
    settle(page)

def angle(page):
    return float(page.locator('.carousel-rig').evaluate("(el)=>parseFloat(el.style.getPropertyValue('--wheel-angle'))"))

def exposed_side_point(page,index):
    # Independent sample of the actually projected quadrilateral. Prefer an
    # exposed point where Chromium still reports empty rig underneath, which
    # proves the coordinate fallback (not merely the native button) works.
    result=page.evaluate("""index=>{
      const viewport=document.querySelector('.carousel-viewport').getBoundingClientRect();
      const slides=[...document.querySelectorAll('.carousel-slide')];
      const active=slides.find(s=>s.classList.contains('is-active')),slide=slides[index];
      const button=slide.querySelector('.carousel-side-select');
      const points=s=>[...s.querySelectorAll('.carousel-face-probe')].map(probe=>{
        const r=probe.getBoundingClientRect();return [r.x,r.y];
      });
      const polygon=points(slide),front=points(active),box=button.getBoundingClientRect();
      function inside(vertices,x,y){
        let sign=0;
        for(let i=0;i<vertices.length;i++){
          const [ax,ay]=vertices[i],[bx,by]=vertices[(i+1)%vertices.length];
          const product=(bx-ax)*(y-ay)-(by-ay)*(x-ax);
          if(Math.abs(product)<.01)continue;
          const next=Math.sign(product);
          if(sign&&next!==sign)return false;
          sign=next;
        }
        return !!sign;
      }
      const candidates=[];
      const left=Math.max(viewport.left,box.left,0),right=Math.min(viewport.right,box.right,innerWidth);
      const top=Math.max(viewport.top,box.top,85),bottom=Math.min(viewport.bottom,box.bottom,innerHeight);
      const activeBox=active.querySelector('.carousel-face').getBoundingClientRect();
      for(let x=Math.ceil(left+2);x<right-1;x+=Math.max(2,Math.floor((right-left)/54))){
        for(let y=Math.ceil(top+8);y<bottom-5;y+=Math.max(6,Math.floor((bottom-top)/13))){
          if(!inside(polygon,x,y)||inside(front,x,y))continue;
          const hit=document.elementFromPoint(x,y),native=hit?.closest('.carousel-side-select')===button;
          // Ignore an actual foreground link, and prefer a location which
          // demonstrably falls through the buggy native 3D hit testing.
          if(hit?.closest('a'))continue;
          const distance=x<activeBox.left?activeBox.left-x:x-activeBox.right;
          candidates.push({point:[x,y],native,distance:Math.abs(distance),mid:Math.abs(y-(top+bottom)*.5)});
        }
      }
      candidates.sort((a,b)=>Number(a.native)-Number(b.native)||a.distance-b.distance||a.mid-b.mid);
      return {point:candidates[0]?.point,native:candidates[0]?.native,visible:candidates.length,fallthrough:candidates.filter(item=>!item.native).length};
    }""",index)
    assert result['point'] is not None and result['visible']>0,(index,result)
    return result

def click_side(page,index,touch=False):
    result=exposed_side_point(page,index)
    if touch:page.touchscreen.tap(*result['point'])
    else:page.mouse.click(*result['point'])
    activate(page,index)
    settle(page)
    return result

def desktop_side_selection(page):
    # Use a coordinate just beyond the active card's edge, where the old
    # carriage hit-testing often fell through to the empty carousel rig.
    coverage=[exposed_side_point(page,index) for index in (1,2)]
    assert all(sample['fallthrough']>10 and not sample['native'] for sample in coverage),coverage
    page.evaluate("""()=>{
      window.qaProjectActions=[];
      document.addEventListener('click',event=>{
        const link=event.target.closest('.project-card a');
        if(link&&!event.defaultPrevented){event.preventDefault();window.qaProjectActions.push(link.href);}
      });
    }""")
    click_side(page,1)
    assert page.evaluate('window.qaProjectActions')==[]
    # Real active project links still receive normal native click events;
    # prevent outbound navigation in this local-only test.
    page.locator('.carousel-slide.is-active .primary-link').click()
    assert page.evaluate('window.qaProjectActions')==['https://github.com/Sh1kami/VEXORA/releases']
    click_side(page,2)
    target=page.get_by_role('button',name='Переместить NEXORA в центр',exact=True)
    target.focus();page.keyboard.press('Enter');activate(page,0);settle(page)
    assert page.evaluate("document.activeElement.id==='project-carousel'")
    target=page.get_by_role('button',name='Переместить SakuraFlow в центр',exact=True)
    target.focus();page.keyboard.press('Space');activate(page,2);settle(page)
    assert page.evaluate("document.activeElement.id==='project-carousel'")
    click_side(page,0)
    assert page.evaluate('window.qaProjectActions')==['https://github.com/Sh1kami/VEXORA/releases']
    print('PASS exposed left/right face real clicks, keyboard Enter/Space, focus and active-only project actions',coverage)

def side_modes_smoke(browser,url):
    for width,height,kwargs in [
        (390,844,{'is_mobile':True,'has_touch':True}),
        (320,710,{'is_mobile':True,'has_touch':True}),
        (1440,900,{'reduced_motion':'reduce'}),
    ]:
        page,logs,requests,cdp,_=setup(browser,url,viewport={'width':width,'height':height},**kwargs)
        show_carousel(page);activate(page,0)
        touch=kwargs.get('has_touch',False)
        if width>=1000:assert page.locator('html').get_attribute('data-fx')=='off'
        click_side(page,1,touch=touch)
        click_side(page,0,touch=touch)
        verify(page,logs,requests);page.close()
        print(f'PASS exposed side selection {width}x{height} '+('native touch tap' if touch else 'reduced motion'))
    page,logs,requests,cdp,_=setup(browser,url)
    show_carousel(page);activate(page,0)
    page.evaluate("document.documentElement.dataset.fxQuality='static'")
    click_side(page,2);click_side(page,0)
    page.locator('.fx-toggle').click()
    assert page.locator('html').get_attribute('data-fx')=='off'
    click_side(page,1)
    verify(page,logs,requests);page.close()
    print('PASS exposed faces in adaptive Static and explicit FX-off')

def drag(page,direction,expect_preview=True,cancel=False,start=None):
    viewport=page.locator('.carousel-viewport')
    current=page.locator('.carousel-slide.is-active .project-visual').bounding_box();assert current
    # Press noninteractive visual artwork, not a real outbound link.
    x,y=start or (current['x']+current['width']*.5,current['y']+current['height']*.56)
    before=angle(page);active=page.locator('#project-carousel').get_attribute('data-active')
    width=viewport.bounding_box()['width'];distance=min(320,max(130,width*.24))
    page.mouse.move(x,y);page.mouse.down()
    page.mouse.move(x+direction*distance*.42,y,steps=7)
    page.wait_for_function("document.querySelector('.carousel-viewport').classList.contains('is-grabbing')")
    assert page.locator('#project-carousel').get_attribute('data-active')==active
    if expect_preview:
        page.wait_for_function(f"Math.abs(parseFloat(document.querySelector('.carousel-rig').style.getPropertyValue('--wheel-angle'))-({before}))>5")
    else:
        assert abs(angle(page)-before)<.1
    page.mouse.move(x+direction*distance,y,steps=8)
    if cancel:
        page.evaluate("document.querySelector('.carousel-viewport').dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,pointerType:'mouse',bubbles:true}))")
    page.mouse.up()
    page.wait_for_function("!document.querySelector('.carousel-viewport').classList.contains('is-grabbing')")
    return active

def main():
    assert (DIST/'index.html').is_file(),'Build with npm --prefix site run build first'
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(PagesHandler,directory=str(DIST)))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}{BASE}'
    try:
        with sync_playwright() as p:
            launch={'args':['--disable-dev-shm-usage','--no-sandbox']}
            if environ.get('CHROMIUM_EXECUTABLE'):launch['executable_path']=environ['CHROMIUM_EXECUTABLE']
            browser=p.chromium.launch(**launch)
            page,logs,requests,cdp,elapsed=setup(browser,url)
            show_carousel(page);activate(page,0)
            desktop_side_selection(page)
            card=page.locator('.carousel-slide.is-active .project-card')
            before=card.bounding_box()
            matrix=card.evaluate('(el)=>getComputedStyle(el).transform')
            for dx,dy in [(0.22,.24),(.69,.39),(.40,.65),(.67,.72)]:
                page.mouse.move(before['x']+before['width']*dx,before['y']+before['height']*dy);page.wait_for_timeout(100)
                after=card.bounding_box()
                assert all(abs(after[key]-before[key])<1.0 for key in ('x','y','width','height')),(before,after)
                assert card.evaluate('(el)=>getComputedStyle(el).transform')==matrix
            print('PASS project pointer hover has zero transform/box drift')
            # Begin on the opposite inactive selector, then drag left. If a
            # residual click fires for SakuraFlow it would incorrectly select
            # index 2 instead of the intended drag result 1.
            drag(page,-1,start=exposed_side_point(page,2)['point']);activate(page,1);settle(page)
            assert page.evaluate('window.qaProjectActions')==['https://github.com/Sh1kami/VEXORA/releases']
            drag(page,1);activate(page,0);settle(page)
            drag(page,1);activate(page,2);settle(page);screenshot(page,'react-drag-sakura')
            drag(page,-1);activate(page,0);settle(page)
            drag(page,-1,cancel=True);activate(page,0);settle(page)
            # Existing keyboard/explicit controls still work; accidental mouse
            # click after release may not select a second card.
            page.locator('.orbit-next').click();activate(page,1);settle(page)
            page.locator('#project-carousel').focus();page.keyboard.press('Home');activate(page,0);settle(page)
            print('PASS mouse capture: continuous 3D angle, click suppression, reverse/wrap/cancel')
            page.evaluate("scrollTo({top:scrollY+document.querySelector('#interests').getBoundingClientRect().top-100,behavior:'instant'})")
            page.wait_for_function("document.querySelectorAll('.interest-card.motion-in-view').length===3")
            # Auto/Lite are the only levels with animated cores. Use the
            # actual current level; test the CSS Minimal/Static guard by
            # setting the decorative presentation attribute in this fixture.
            quality=page.locator('html').get_attribute('data-fx-quality')
            if quality in ('auto','lite'):
                names=page.locator('.game-core').evaluate_all('(els)=>els.map(el=>getComputedStyle(el).animationName)')
                assert names==['voxel-hover','city-drive','prism-drift'],names
            page.wait_for_function("Array.from(document.querySelectorAll('.interest-card')).every(el=>getComputedStyle(el).opacity==='1')",timeout=9000)
            # Test a healthy Auto presentation on the real built DOM even if
            # this shared headless machine has already auto-downgraded. Verify
            # actual motion (matrices), not merely animation-name strings.
            sample=page.evaluate("""async()=>{
              const root=document.documentElement,prior=root.dataset.fxQuality;
              root.dataset.fxQuality='auto';
              const cores=[...document.querySelectorAll('.game-core')];
              const names=cores.map(el=>getComputedStyle(el).animationName);
              const before=cores.map(el=>getComputedStyle(el).transform);
              await new Promise(resolve=>setTimeout(resolve,650));
              if(root.dataset.fxQuality!=='auto')root.dataset.fxQuality='auto';
              const after=cores.map(el=>getComputedStyle(el).transform);
              const states=cores.map(el=>getComputedStyle(el).animationPlayState);
              return {prior,names,before,after,states};
            }""")
            assert sample['names']==['voxel-hover','city-drive','prism-drift'],sample
            assert all(a!=b for a,b in zip(sample['before'],sample['after'])),sample
            assert sample['states']==['running']*3,sample
            screenshot(page,'react-interests-auto-motion')
            page.evaluate("document.documentElement.dataset.fxQuality='minimal'")
            assert page.locator('.game-core').evaluate_all("(els)=>els.every(el=>getComputedStyle(el).animationName==='none')")
            page.evaluate("document.documentElement.dataset.fxQuality='static'")
            assert page.locator('.game-core').evaluate_all("(els)=>els.every(el=>getComputedStyle(el).animationName==='none')")
            page.evaluate("document.documentElement.dataset.fxQuality='auto';scrollTo({top:0,behavior:'instant'})")
            page.wait_for_function("!document.querySelector('.interest-card.motion-in-view')")
            assert page.locator('.game-core').evaluate_all("(els)=>els.every(el=>getComputedStyle(el).animationPlayState==='paused')")
            page.locator('.fx-toggle').click()
            assert page.locator('html').get_attribute('data-fx')=='off'
            show_carousel(page);activate(page,0)
            drag(page,-1,expect_preview=False);activate(page,1)
            verify(page,logs,requests);page.close()
            print('PASS distinct lower animations, offscreen/Minimal/Static pause, FX-off drag snap')

            side_modes_smoke(browser,url)

            # Real browser with a deliberately slowed renderer: never force a
            # specific adaptive level on fast hardware; the reported level and
            # responsive controls are measured. The adaptive algorithm's own
            # dedicated tests exercise downgrade boundaries.
            page,logs,requests,cdp,elapsed=setup(browser,url,throttle=6)
            # Test a real keyboard action immediately after the tiny entry,
            # before waiting for decorative Canvas or the image decode.
            early=monotonic();page.locator('#project-carousel').focus();page.keyboard.press('ArrowRight');activate(page,1)
            early_latency=monotonic()-early
            page.keyboard.press('Home');activate(page,0)
            page.evaluate("scrollTo({top:0,behavior:'instant'})")
            assert early_latency<10,(early_latency,'initial keyboard control stalled')
            page.wait_for_function("['auto','lite','minimal','static'].includes(document.documentElement.dataset.fxQuality)",timeout=20000)
            # The actual upgrade/downgrade thresholds are heuristic, so a
            # faster CI runner may simply stay Auto if it draws comfortably.
            page.wait_for_function("Number(document.querySelector('#spacefield').dataset.frames)>=12||document.querySelector('#spacefield').dataset.frozen==='true'",timeout=30000)
            try:page.wait_for_function("['minimal','static'].includes(document.documentElement.dataset.fxQuality)",timeout=18000)
            except Exception:pass
            level=page.locator('html').get_attribute('data-fx-quality')
            if level=='static':
                before=page.locator('#spacefield').get_attribute('data-frames');page.wait_for_timeout(850)
                assert page.locator('#spacefield').get_attribute('data-frames')==before
                assert page.locator('#spacefield').get_attribute('data-frozen')=='true'
                assert page.locator('#spacefield').get_attribute('data-running')=='false'
            assert level in ('auto','lite','minimal','static')
            show_carousel(page);activate(page,0)
            start=monotonic();page.locator('.orbit-next').click(timeout=15000);activate(page,1)
            click_time=monotonic()-start
            assert click_time<12,(click_time,'control stalled under CPU throttle')
            page.locator('#project-carousel').focus();page.keyboard.press('End');activate(page,2)
            page.locator('.fx-toggle').click(timeout=15000)
            assert page.locator('html').get_attribute('data-fx')=='off'
            page.wait_for_function("document.querySelector('#spacefield').dataset.running==='false'",timeout=10000)
            screenshot(page,'react-cpu-throttled')
            paint=page.evaluate("performance.getEntriesByType('paint').map(p=>[p.name,Math.round(p.startTime)])")
            marks=page.evaluate("performance.getEntriesByType('mark').filter(p=>p.name.startsWith('portfolio-')).map(p=>[p.name,Math.round(p.startTime)])")
            ready=next(value for name,value in marks if name=='portfolio-controls-ready')
            decor=next(value for name,value in marks if name=='portfolio-decoration-ready')
            assert ready<=decor,marks
            print(f'PASS real 6× CPU throttle: progressive controls {elapsed:.2f}s, early keyboard {early_latency:.2f}s, quality {level}, click {click_time:.2f}s, paints {paint}, browser marks {marks}; carousel/FX usable')
            verify(page,logs,requests);page.close();browser.close()
    finally:server.shutdown()

if __name__=='__main__':main()
