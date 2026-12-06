"""Open the delivered file URL, import the unseeded week's real save via Settings,
export it through the download control, reload, then play another bedtime."""
import economy_week as week
from ribbon_mouse import *
import json
OUT=ROOT/'test-results'/'v51'/'economy-offline';OUT.mkdir(parents=True,exist_ok=True)
week.OUT=OUT
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--chrome',action='store_true');parser.add_argument('--file');args=parser.parse_args()
    source=ROOT/'test-results/v51/economy-week/morning-eight-save.json'
    expected=json.loads(source.read_text(encoding='utf-8'))
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome' if args.chrome else None)
        context=browser.new_context(viewport={'width':1440,'height':900});context.tracing.start(screenshots=True,snapshots=True)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        try:
            start(page,(Path(args.file).resolve() if args.file else ROOT/'index.html').as_uri())
            page.locator('#v5Pause').click();page.locator('#v5Settings').click()
            with page.expect_file_chooser() as pick:page.locator('#v52Import').click()
            pick.value.set_files(source)
            page.wait_for_function('LittleTradingPost.getState().day===8')
            page.locator('#v5Continue').click()
            assert state(page)['economy']==expected['economy']
            page.locator('#v5Pause').click();page.locator('#v5Settings').click()
            with page.expect_download() as download:page.locator('#v52Export').click()
            download.value.save_as(OUT/'offline-export.json')
            assert json.loads((OUT/'offline-export.json').read_text(encoding='utf-8'))['economy']==expected['economy']
            page.locator('#v4SettingSave').click();page.locator('#v5Continue').click()
            page.reload();page.locator('#v5Continue').click()
            assert state(page)['economy']==expected['economy']
            page.locator('#economyPlans').click();page.screenshot(path=OUT/'offline-day-eight.png')
            page.get_by_role('button',name='BACK TO MY DAY',exact=True).click()
            week.home_and_sleep(page)
            assert state(page)['day']==9 and not state(page)['dead']
            page.screenshot(path=OUT/'offline-morning-nine.png')
            assert not errors,errors
            print('PASS: exact offline file, normal Settings import/export, reload, continued through morning nine',flush=True)
        finally:
            page.screenshot(path=OUT/'last-screen.png')
            context.tracing.stop(path=OUT/'offline.zip');browser.close()
