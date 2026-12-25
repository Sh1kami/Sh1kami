"""Bandcamp UI integration. All provider iframe responses are synthetic.
No media, audio streams, or real provider playback is requested."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from os import environ
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from browser_smoke import QuietHandler, shot

ROOT=Path(__file__).resolve().parents[1]
IDS=['1965588240','461284719','3268007704']
LINKS=['https://aetheraudio.bandcamp.com/track/catharsis','https://nuagesmusic.bandcamp.com/track/closer','https://johannjohannsson.bandcamp.com/track/heptapod-b','https://www.deutschegrammophon.com/en/artists/max-richter/videos/path-5-delta-370313','https://music.youtube.com/watch?v=ZEfTNcM-HY0','https://music.youtube.com/watch?v=ZsUOr3Anubw']
def embed(id):return 'https://bandcamp.com/EmbeddedPlayer/v=2/track='+id+'/size=large/tracklist=false/artwork=small/'
MOCK_PLAYER='<!doctype html><meta charset="utf-8"><title>Bandcamp test only</title><body style="background:#222;color:#ddd;font:15px sans-serif;margin:0;padding:12px"><p>Bandcamp / LOCAL TEST FIXTURE</p><p>Visible official-player slot — no music</p><button>▶</button></body>'

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT/'site'/'dist')))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/Sh1kami/'
    try:
        with sync_playwright() as p:
            args={'args':['--disable-dev-shm-usage']}
            if environ.get('CHROMIUM_EXECUTABLE'):args['executable_path']=environ['CHROMIUM_EXECUTABLE']
            browser=p.chromium.launch(**args)
            for name,width,height,reduced in [('desktop',1440,900,False),('mobile',390,844,False),('narrow',320,710,True)]:
                page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
                    is_mobile=name!='desktop',has_touch=name!='desktop',reduced_motion='reduce' if reduced else 'no-preference')
                requests=[];errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                def route_request(route):
                    parsed=urlsplit(route.request.url)
                    if parsed.hostname=='127.0.0.1':route.continue_();return
                    requests.append(route.request.url)
                    if route.request.url in [embed(id) for id in IDS]:
                        route.fulfill(status=200,content_type='text/html',body=MOCK_PLAYER)
                    else:route.abort()
                page.route('**/*',route_request)
                page.goto(url,wait_until='networkidle')
                panel=page.locator('.music-panel');panel.scroll_into_view_if_needed()
                page.wait_for_function("!document.querySelector('.music-panel').classList.contains('is-pending')")
                cards=panel.locator('.track-link');inline=panel.locator('#music-player-inline')
                assert requests==[] and panel.locator('iframe,audio,video,dialog').count()==0 and inline.is_hidden()
                assert cards.count()==6
                assert cards.evaluate_all('(links)=>links.map(a=>a.href)')==LINKS
                assert cards.evaluate_all('(links)=>links.slice(0,3).map(a=>a.dataset.bandcampId)')==IDS
                assert panel.locator('a[data-bandcamp-id]').count()==3
                for index in range(3,6):
                    assert cards.nth(index).get_attribute('role') is None
                    assert cards.nth(index).locator('.track-label').inner_text()=='Официальная ссылка ↗'
                shot(page,f'{name}-bandcamp-idle')
                for index,id in enumerate(IDS):
                    link=cards.nth(index)
                    if index==0:link.focus();page.keyboard.press('Space')
                    else:link.click()
                    assert inline.is_visible() and page.url==url and panel.locator('iframe').count()==1
                    frame=inline.locator('iframe')
                    assert frame.get_attribute('src')==embed(id)
                    assert inline.locator('[data-player-link]').get_attribute('href')==LINKS[index]
                    assert link.get_attribute('aria-expanded')=='true'
                    assert link.locator('.track-label').inner_text()=='Плеер открыт'
                    assert panel.locator('[data-now-title]').inner_text()==link.locator('.track-title').inner_text()
                    assert 'предложить купить' in panel.locator('[data-player-status]').inner_text()
                    assert panel.get_attribute('data-audio-state') is None
                    assert panel.locator('.music-disc').evaluate("el=>getComputedStyle(el).animationName")=='none'
                    box=frame.bounding_box();assert box['width']>=280 and box['height']>=120,box
                    assert box['x']>=0 and box['x']+box['width']<=width+1,box
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    assert panel.locator('audio,video,dialog,[data-eq-bar]').count()==0
                    page.frame_locator('#music-player-inline iframe').locator('button').wait_for()
                    if index==0:
                        shot(page,f'{name}-bandcamp-fixture-open')
                        link.click();assert panel.locator('iframe').count()==1
                        assert len(requests)==1
                inline.locator('[data-player-close]').click()
                assert inline.is_hidden() and panel.locator('iframe').count()==0
                assert cards.nth(2).evaluate('a=>document.activeElement===a')
                assert cards.nth(2).get_attribute('aria-expanded')=='false'
                assert requests==[embed(id) for id in IDS],requests
                assert not errors,errors
                page.close()
                print(f'PASS {name}: three official inline widget fixtures, three honest external links, zero initial third-party requests, no fake play state or overflow')
            page=browser.new_page(java_script_enabled=False,viewport={'width':390,'height':844})
            page.route('**/*',lambda route:route.continue_() if urlsplit(route.request.url).hostname=='127.0.0.1' else route.abort())
            page.goto(url,wait_until='networkidle')
            assert page.locator('iframe,audio,video').count()==0
            assert page.locator('.track-link').evaluate_all('(links)=>links.map(a=>a.href)')==LINKS
            page.close();browser.close()
            print('PASS no JavaScript: six native official links, zero media')
    finally:server.shutdown()
if __name__=='__main__':main()
