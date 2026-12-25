"""Production Spotify UI integration test. The official script and compact
iframe response are fully synthetic; no real media, account or playback."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from os import environ
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from browser_smoke import QuietHandler, shot

ROOT=Path(__file__).resolve().parents[1]
IDS=['0MC6LfBcq3EgLMThwvpZHj','227lI6VAHCh3wO0miqje7t','0nRdnxsdmiN5XESagITLS0','5AMfXWOMR5230Mh4ugh4oi','29VdNzgJIxzlIDkIYjFQqS','6RUlJmuQnXz5KjIeaQ9x8p']
MOCK_API="""window.onSpotifyIframeApiReady({createController(host, options, callback){
 const id=options.uri.split(':').pop();
 const frame=document.createElement('iframe');
 frame.src='https://open.spotify.com/embed/track/'+id;
 frame.title='Spotify compact TEST FIXTURE';frame.width='100%';frame.height='152';
 host.replaceWith(frame);
 const events={};let dead=false;
 const emit=(name,data)=>{if(!dead)(events[name]||[]).forEach(fn=>fn({data}));};
 const data={playingURI:options.uri,isPaused:false,isBuffering:false,position:12000,duration:240000};
 const controller={
  addListener(name,fn){(events[name]??=[]).push(fn);},
  play(){emit('playback_started',{playingURI:options.uri});emit('playback_update',data);},
  pause(){emit('playback_update',{...data,isPaused:true});},
  destroy(){dead=true;frame.remove();}
 };
 window.qaSpotifyControllers=(window.qaSpotifyControllers||0)+1;
 callback(controller);setTimeout(()=>emit('ready',{}),10);
}});"""
MOCK_PLAYER='<!doctype html><meta charset="utf-8"><title>Spotify test only</title><body style="background:#202020;color:#ddd;font:15px sans-serif;margin:0;padding:18px"><p>Spotify / LOCAL TEST FIXTURE</p><p>Visible player controls — no media</p><button>▶</button></body>'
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
                    if parsed.hostname=='open.spotify.com' and parsed.path=='/embed/iframe-api/v1':
                        route.fulfill(status=200,content_type='application/javascript',body=MOCK_API)
                    elif parsed.hostname=='open.spotify.com' and parsed.path.removeprefix('/embed/track/') in IDS:
                        route.fulfill(status=200,content_type='text/html',body=MOCK_PLAYER)
                    else:route.abort()
                page.route('**/*',route_request)
                page.goto(url,wait_until='networkidle')
                panel=page.locator('.music-panel')
                panel.scroll_into_view_if_needed()
                page.wait_for_function("!document.querySelector('.music-panel').classList.contains('is-pending')")
                assert requests==[] and panel.locator('iframe,audio,video,dialog').count()==0
                cards=panel.locator('.track-link')
                assert cards.count()==6
                assert cards.evaluate_all('(links)=>links.map(a=>a.dataset.spotifyId)')==IDS
                inline=panel.locator('#music-player-inline')
                assert inline.is_hidden()
                if not reduced:page.evaluate("document.documentElement.dataset.fxQuality='auto'")
                shot(page,f'{name}-spotify-idle')
                for index in [0,3,5]:
                    link=cards.nth(index)
                    if index==0:link.focus();page.keyboard.press('Space')
                    else:link.click()
                    page.wait_for_function("document.querySelector('.music-panel').dataset.audioState==='playing'")
                    assert inline.is_visible() and page.url==url and panel.locator('iframe').count()==1
                    frame=inline.locator('iframe')
                    assert urlsplit(frame.get_attribute('src')).path=='/embed/track/'+IDS[index]
                    assert inline.locator('[data-player-link]').get_attribute('href')=='https://open.spotify.com/track/'+IDS[index]
                    assert link.get_attribute('aria-pressed')=='true'
                    assert panel.locator('[data-now-title]').inner_text()==link.locator('.track-title').inner_text()
                    assert panel.locator('[data-now-time]').inner_text()=='0:12 / 4:00'
                    box=frame.bounding_box();assert box['width']>=280 and box['height']>=152,box
                    assert box['x']>=0 and box['x']+box['width']<=width+1,box
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    assert panel.locator('[data-eq-bar],audio,video,dialog').count()==0
                    page.frame_locator('#music-player-inline iframe').locator('button').wait_for()
                    if index==0:
                        shot(page,f'{name}-spotify-fixture-playing')
                        link.click();page.wait_for_function("document.querySelector('.music-panel').dataset.audioState==='paused'")
                        assert link.get_attribute('aria-pressed')=='false'
                        link.click();page.wait_for_function("document.querySelector('.music-panel').dataset.audioState==='playing'")
                        assert page.evaluate('window.qaSpotifyControllers')==1
                    else:assert page.evaluate('window.qaSpotifyControllers')==({3:2,5:3}[index])
                inline.locator('[data-player-close]').click()
                assert inline.is_hidden() and panel.locator('iframe').count()==0
                assert cards.nth(5).evaluate('a=>document.activeElement===a')
                assert panel.get_attribute('data-audio-state')=='idle'
                assert len(requests)==4 and requests[0].endswith('/embed/iframe-api/v1'),requests
                assert not errors,errors
                page.close()
                print(f'PASS {name}: zero initial external requests, one visible inline compact provider fixture, play/pause/switch/close/focus, no audio/video/modal or overflow')
            # No-JS stays ordinary official catalog links with no provider load.
            page=browser.new_page(java_script_enabled=False,viewport={'width':390,'height':844})
            page.route('**/*',lambda route:route.continue_() if urlsplit(route.request.url).hostname=='127.0.0.1' else route.abort())
            page.goto(url,wait_until='networkidle')
            assert page.locator('iframe,audio,video').count()==0
            assert page.locator('.track-link').evaluate_all('(links)=>links.map(a=>a.href)')==['https://open.spotify.com/track/'+i for i in IDS]
            page.close();browser.close()
            print('PASS no JavaScript: six native official links, zero media')
    finally:server.shutdown()
if __name__=='__main__':main()
