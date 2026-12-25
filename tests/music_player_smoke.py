"""Official player UI: synthetic API and iframe responses only, no media."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from os import environ
from threading import Thread
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright
from browser_smoke import QuietHandler,shot
ROOT=Path(__file__).resolve().parents[1]
IDS=['xGGtN5XMOiI','Fds3Z7TBjlQ','KzaqrQuwr1k','PjJQD7m1IEg','ZEfTNcM-HY0','ZsUOr3Anubw']
API="""window.YT={Player:class{
constructor(iframe,config){this.frame=iframe;this.events=config.events;window.fixture=this;this.count=0;setTimeout(()=>this.events.onReady({target:this}),50);}
playVideo(){this.count++;if(this.count===1&&this.frame.src.includes('xGGtN5XMOiI'))this.events.onAutoplayBlocked({target:this});else this.events.onStateChange({target:this,data:1});}
pauseVideo(){this.events.onStateChange({target:this,data:2});}
destroy(){this.frame.remove();}
}};window.onYouTubeIframeAPIReady();"""
FRAME='<!doctype html><meta charset="utf-8"><body style="margin:0;background:#151515;color:#eee;display:grid;place-items:center;height:100vh;font:14px sans-serif"><div style="text-align:center">YouTube player fixture<br><button style="margin:12px">▶</button><br>LOCAL TEST ONLY</div></body>'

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
                page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,is_mobile=name!='desktop',has_touch=name!='desktop',reduced_motion='reduce')
                requests=[];errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                def route_request(route):
                    u=urlsplit(route.request.url)
                    if u.hostname=='127.0.0.1':route.continue_();return
                    requests.append(route.request.url)
                    if u.hostname=='www.youtube.com' and u.path=='/iframe_api':
                        route.fulfill(status=200,content_type='application/javascript',body=API)
                    elif u.hostname=='www.youtube.com' and u.path in ['/embed/'+id for id in IDS]:
                        route.fulfill(status=200,content_type='text/html',body=FRAME)
                    else:route.abort()
                page.context.route('**/*',route_request)
                page.goto(url,wait_until='networkidle')
                panel=page.locator('.music-panel');panel.scroll_into_view_if_needed()
                cards=panel.locator('.track-link');slot=panel.locator('[data-youtube-slot]')
                assert requests==[] and slot.is_hidden() and panel.locator('iframe,audio,video').count()==0
                assert cards.count()==6
                assert cards.evaluate_all("(links)=>links.map(a=>a.href)")==["https://music.youtube.com/watch?v="+i for i in IDS]
                shot(page,f'{name}-youtube-idle')
                for index,id in enumerate(IDS):
                    card=cards.nth(index)
                    if index==0:card.focus();page.keyboard.press('Space')
                    else:card.click()
                    frame=slot.locator('iframe');frame.wait_for()
                    assert panel.locator('iframe').count()==1 and slot.is_visible() and page.url==url
                    u=urlsplit(frame.get_attribute('src'));q=parse_qs(u.query)
                    assert u.hostname=='www.youtube.com' and u.path=='/embed/'+id and q['controls']==['1'] and q['autoplay']==['0']
                    assert q['origin']==[urlsplit(url).scheme+'://'+urlsplit(url).netloc]
                    box=frame.bounding_box();assert 200<=box['width']<=240.5 and 200<=box['height']<=200.5 and box['x']>=0 and box['x']+box['width']<=width+1,box
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    assert slot.locator('[data-now-title]').inner_text()==card.locator('.track-title').inner_text()
                    assert slot.locator('[data-player-link]').get_attribute('href')=='https://music.youtube.com/watch?v='+id
                    frame.content_frame.locator('button').wait_for()
                    if index==0:
                        page.wait_for_function("document.querySelector('.music-panel').dataset.playerState==='ready'")
                        assert 'Нажми' in slot.locator('[data-player-status]').inner_text()
                        card.click()
                    page.wait_for_function("document.querySelector('.music-panel').dataset.playerState==='playing'")
                    assert card.get_attribute('aria-pressed')=='true'
                    if index==0:
                        shot(page,f'{name}-youtube-playing-fixture')
                        card.click()
                        page.wait_for_function("document.querySelector('.music-panel').dataset.playerState==='paused'")
                        card.click()
                        page.wait_for_function("document.querySelector('.music-panel').dataset.playerState==='playing'")
                        page.evaluate("scrollTo(0,0)")
                        page.wait_for_function("document.querySelector('.music-panel').dataset.playerState==='paused'")
                page.evaluate("window.fixture.events.onError({data:101})")
                assert panel.get_attribute('data-player-state')=='error' and slot.locator('iframe').count()==0
                assert 'недоступно' in slot.locator('[data-player-status]').inner_text()
                slot.locator('[data-player-close]').click()
                assert slot.is_hidden() and panel.locator('iframe').count()==0
                assert cards.nth(5).evaluate('a=>document.activeElement===a')
                assert len([u for u in requests if '/iframe_api' in u])==1
                assert len([u for u in requests if '/embed/' in u])==6
                assert not errors,errors
                page.close()
                print(f'PASS {name}: six official fixture IDs, play/pause/block/error/close/offscreen, compact size {box['width']}×{box['height']}, no overflow/initial requests',flush=True)
            page=browser.new_page(java_script_enabled=False,viewport={'width':390,'height':844})
            page.context.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.abort())
            page.goto(url,wait_until='networkidle')
            assert page.locator('iframe,audio,video').count()==0
            assert page.locator('.track-link[target="_blank"]').count()==6
            assert page.locator('.track-link[role="button"]').count()==0
            page.close();browser.close();print('PASS no JavaScript: six native official links')
    finally:server.shutdown()
if __name__=='__main__':main()
