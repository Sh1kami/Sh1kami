"""Native music links: intercept every external request; never load media."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from os import environ
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from browser_smoke import QuietHandler, shot

ROOT=Path(__file__).resolve().parents[1]
LINKS=['https://aetheraudio.bandcamp.com/track/catharsis','https://nuagesmusic.bandcamp.com/track/closer','https://johannjohannsson.bandcamp.com/track/heptapod-b','https://www.deutschegrammophon.com/en/artists/max-richter/videos/path-5-delta-370313','https://music.youtube.com/watch?v=ZEfTNcM-HY0','https://music.youtube.com/watch?v=ZsUOr3Anubw']

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT/'site'/'dist')))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/Sh1kami/'
    try:
        with sync_playwright() as p:
            args={'args':['--disable-dev-shm-usage']}
            if environ.get('CHROMIUM_EXECUTABLE'):args['executable_path']=environ['CHROMIUM_EXECUTABLE']
            browser=p.chromium.launch(**args)
            for name,width,height,js in [('desktop',1440,900,True),('mobile',390,844,True),('narrow',320,710,True),('no-js',390,844,False)]:
                page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
                    is_mobile=name!='desktop',has_touch=name!='desktop',java_script_enabled=js)
                requests=[];errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                def route_request(route):
                    if urlsplit(route.request.url).hostname=='127.0.0.1':route.continue_();return
                    requests.append(route.request.url)
                    route.fulfill(status=200,content_type='text/html',body='<title>Navigation fixture</title>')
                page.context.route('**/*',route_request)
                page.goto(url,wait_until='networkidle')
                panel=page.locator('.music-panel');panel.scroll_into_view_if_needed()
                if js:page.wait_for_function("!document.querySelector('.music-panel').classList.contains('is-pending')")
                cards=panel.locator('.track-link')
                assert requests==[] and panel.locator('iframe,audio,video,dialog,button,[data-player-status],[data-bandcamp-id]').count()==0
                assert cards.count()==6 and cards.evaluate_all('(links)=>links.map(a=>a.href)')==LINKS
                assert panel.locator('.music-disc').evaluate("el=>getComputedStyle(el).animationName")=='none'
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                for card in cards.all():
                    assert card.get_attribute('role') is None and card.get_attribute('aria-expanded') is None
                    assert card.get_attribute('target')=='_blank' and card.get_attribute('rel')=='noopener noreferrer'
                    box=card.bounding_box();assert box['x']>=0 and box['x']+box['width']<=width+1 and box['height']>=44,box
                shot(page,f'{name}-music-links')
                for idx,link in enumerate(LINKS):
                    with page.context.expect_page() as new_page:
                        if idx==0:
                            cards.nth(idx).focus();page.keyboard.press('Enter')
                        else:cards.nth(idx).click()
                    popup=new_page.value
                    popup.wait_for_url(link)
                    assert requests==LINKS[:idx+1],requests
                    assert page.url==url
                    popup.close()
                assert not errors,errors
                page.close()
                print(f'PASS {name}: all six native links, zero external resources before click, no embeds, no overflow')
            browser.close()
    finally:server.shutdown()
if __name__=='__main__':main()
