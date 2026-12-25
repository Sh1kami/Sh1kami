"""Test the real production player lifecycle; intercept ALL remote requests.
The iframe response is a synthetic HTML fixture, never music or video."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from os import environ
from threading import Thread
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright
from browser_smoke import QuietHandler, shot

ROOT=Path(__file__).resolve().parents[1]
IDS=[None,'Fds3Z7TBjlQ','F0ahB25FJ6o','PjJQD7m1IEg','ZEfTNcM-HY0']

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT/'site'/'dist')))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/Sh1kami/'
    try:
        with sync_playwright() as p:
            args={'args':['--disable-dev-shm-usage']}
            if environ.get('CHROMIUM_EXECUTABLE'):args['executable_path']=environ['CHROMIUM_EXECUTABLE']
            browser=p.chromium.launch(**args)
            for name,width,height in [('desktop',1440,900),('mobile',390,844),('narrow',320,710)]:
                page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
                    is_mobile=name!='desktop',has_touch=name!='desktop',reduced_motion='reduce')
                external=[];errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                def route_request(route):
                    parsed=urlsplit(route.request.url)
                    if parsed.hostname=='127.0.0.1':
                        route.continue_();return
                    external.append(route.request.url)
                    if parsed.hostname=='www.youtube-nocookie.com' and parsed.path.startswith('/embed/'):
                        route.fulfill(status=200,content_type='text/html',body='<!doctype html><title>Mock player</title><body style="background:#080808;color:#ddd;font:16px sans-serif;display:grid;place-items:center;min-height:90vh;margin:0"><p>LOCAL TEST FIXTURE / NO MEDIA</p></body>')
                    else:
                        route.abort()
                page.route('**/*',route_request)
                page.goto(url,wait_until='networkidle')
                assert external==[] and page.locator('iframe').count()==0
                page.locator('.music-panel').scroll_into_view_if_needed()
                shot(page,f'{name}-music-cards')
                cards=page.locator('.track-link')
                assert cards.count()==6
                assert cards.evaluate_all('(links)=>links.slice(0,5).map(a=>a.dataset.youtubeVideoId)')==IDS
                assert cards.last.get_attribute('href').startswith('https://music.youtube.com/search?')
                assert cards.last.get_attribute('data-youtube-video-id') is None
                dialog=page.locator('#music-player-dialog')
                assert dialog.is_hidden()
                assert cards.first.get_attribute('href').startswith('https://music.youtube.com/search?')
                assert cards.first.get_attribute('data-youtube-video-id') is None
                for index in [1,4]:
                    link=cards.nth(index)
                    if index==1:
                        link.focus();page.keyboard.press('Enter')
                    else:
                        link.click()
                    assert dialog.is_visible() and page.url==url
                    iframe=dialog.locator('iframe')
                    assert iframe.count()==1
                    src=iframe.get_attribute('src');parsed=urlsplit(src)
                    assert parsed.hostname=='www.youtube-nocookie.com'
                    assert parsed.path=='/embed/'+IDS[index]
                    assert parse_qs(parsed.query)=={'autoplay':['0'],'controls':['1'],'playsinline':['1']}
                    assert dialog.locator('[data-player-link]').get_attribute('href')=='https://www.youtube.com/watch?v='+IDS[index]
                    assert dialog.locator('#music-player-title').inner_text()==link.locator('.track-title').inner_text()
                    assert page.evaluate('document.activeElement.hasAttribute("data-player-close")')
                    iframe_box=iframe.bounding_box();assert iframe_box['width']>=200 and iframe_box['height']>=200,iframe_box
                    assert iframe_box['x']>=0 and iframe_box['x']+iframe_box['width']<=width+1,iframe_box
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    page.frame_locator('#music-player-dialog iframe').locator('p').wait_for()
                    if index==1:
                        shot(page,f'{name}-player-fixture')
                        # Native focus handling and Escape close.
                        page.keyboard.press('Escape')
                    else:
                        dialog.locator('[data-player-close]').click()
                    assert dialog.is_hidden()
                    page.wait_for_function('!document.querySelector("#music-player-dialog iframe")')
                    assert link.evaluate('a=>document.activeElement===a')
                assert len(external)==2 and all(urlsplit(x).hostname=='www.youtube-nocookie.com' for x in external),external
                assert not errors,errors
                page.close()
                print(f'PASS {name}: zero initial external requests, single visible official iframe with mock response, fallback and Escape/close/focus, no overflow')
            page=browser.new_page(java_script_enabled=False,viewport={'width':390,'height':844})
            page.route('**/*',lambda route:route.continue_() if urlsplit(route.request.url).hostname=='127.0.0.1' else route.abort())
            page.goto(url,wait_until='networkidle')
            assert page.locator('iframe').count()==0
            expected=['https://www.youtube.com/watch?v='+i for i in IDS[1:]]
            assert page.locator('.track-link').evaluate_all('(links)=>links.slice(1,5).map(a=>a.href)')==expected
            assert page.locator('.track-link').first.get_attribute('href').startswith('https://music.youtube.com/search?')
            assert page.locator('.track-link').last.get_attribute('href').startswith('https://music.youtube.com/search?')
            page.close();browser.close()
            print('PASS no JavaScript: native links remain available, no iframe or media')
    finally:server.shutdown()

if __name__=='__main__':main()
