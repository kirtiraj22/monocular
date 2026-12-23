import pathlib, subprocess
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).parents[2]
subprocess.run('npx esbuild tests/browser/page.ts tests/browser/worker.ts --bundle --format=esm --outdir=.browser-build', shell=True, check=True, cwd=root)

def serve(route):
    name = route.request.url.rsplit('/', 1)[-1]
    if name.endswith('.js'):
        route.fulfill(body=(root / '.browser-build' / name).read_bytes(), content_type='text/javascript')
    else:
        route.fulfill(body='<script type="module" src="/page.js"></script>', content_type='text/html')

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.route('http://localhost/**', serve)
    page.goto('http://localhost/')
    page.wait_for_function('window.result')
    result = page.evaluate('window.result')
    print(result)
    assert result['info']['video']['width'] == 160
    assert result['playedWidth'] == 160
    assert result['progress'] == 1
    assert result['cancelled'] == 'cancelled'
    browser.close()
