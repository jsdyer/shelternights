from pathlib import Path
from playwright.sync_api import sync_playwright
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import csv, os, threading
root=Path(__file__).resolve().parents[1]
out=root/'browser-checks'
out.mkdir(exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=os.getenv('SITE',f'http://127.0.0.1:{server.server_port}/')
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None)
 for width in (320,390,1300):
    page=browser.new_page(viewport={'width':width,'height':844})
    page.route('**/assets/tool-metrics.js*',lambda r:r.fulfill(content_type='application/javascript',body=''))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function("document.querySelector('#permalink').href.includes('edition=')")
    assert not page.locator('#error').is_visible()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.screenshot(path=out/f'{width}.png',full_page=True)
    page.select_option('#capture','0')
    page.wait_for_function("location.hash.includes('edition=1939aa21')")
    page.click('#example')
    assert page.input_value('#pick')=='2026-12-22'
    assert '83 of 143' in page.inner_text('#total')
    assert '83 of 83' in page.inner_text('#contrast')
    assert '58.0%' in page.inner_text('#total')
    assert page.locator('#difference a').get_attribute('href')=='#sources'
    page.locator('#why summary').press('Enter')
    assert page.locator('#why dl').is_visible()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.screenshot(path=out/f'{width}-comparison.png',full_page=True)
    with page.expect_download() as d:page.click('#csv')
    with open(d.value.path(),encoding='utf-8-sig',newline='') as f:
        row=next(r for r in csv.DictReader(f) if r['Date']=='2026-12-22')
    assert [row[k] for k in ['Occupied','Capacity','City summary occupied spaces','City summary capacity']]==['83','143','83','83']
    page.select_option('#sector','Men')
    assert '17 of 22' in page.inner_text('#total')
    assert not page.locator('#city').is_visible()
    page.click('#warm')
    page.select_option('#season','2024')
    assert 'No summary saved' in page.inner_text('#contrast')
    page.click('#family')
    assert not page.locator('#city').is_visible()
    assert 'rooms' in page.inner_text('#total')
    page.select_option('#season','2024')
    page.select_option('#temp','0')
    page.locator("#calendar button").first.click()
    assert '°C' in page.inner_text('#cold')
    link=page.locator('#permalink').get_attribute('href')
    page.reload()
    page.wait_for_function("document.querySelector('#permalink').href.includes('edition=')")
    assert page.locator('#permalink').get_attribute('href')==link
    with page.expect_download() as d:page.click('#csv')
    assert d.value.path().stat().st_size>50
    assert not errors,errors
    page.close()
 browser.close()
server.shutdown()
