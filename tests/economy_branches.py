"""Focused seeded economy interruptions and an unseeded family/treasure alternative."""
import economy_week as week
from ribbon_mouse import *
OUT=ROOT/'test-results'/'v51'/'economy-branches';OUT.mkdir(parents=True,exist_ok=True)
week.OUT=OUT

def seeded_transactions(page,url):
    start(page,url)
    base=state(page)
    base.update(location='den',playerPos=[350,350],honey=5,tutorial={'enabled':False,'completed':True,'step':8})
    base['inv']={'leaf':4,'stick':2,'berry':3}
    fern=cub(base,'fern');fern.update(location='den',worldPos=[295,350],worldTarget=[295,350],travelPlan=None,meetPlan=None,honey=3,inv={'mouse':1,'berry':2,'stick':1},reservedInv={'mouse':1})
    assert page.evaluate('(s)=>LittleTradingPost.importSave(s)',base)
    week.meet_customer(page,'fern');page.locator('#householdRequest').click()
    page.get_by_role('button',name='ASK FOR THIS OFFER',exact=True).click()
    frozen=state(page);page.wait_for_timeout(500)
    assert [n['worldPos'] for n in state(page)['npcs']]==[n['worldPos'] for n in frozen['npcs']]
    page.get_by_role('button',name='KEEP MY SUPPLIES',exact=True).click()
    assert state(page)['inv']==frozen['inv'] and state(page)['honey']==frozen['honey']
    week.meet_customer(page,'fern');page.locator('#householdRequest').click()
    page.get_by_role('button',name='ASK FOR THIS OFFER',exact=True).click()
    before=state(page)
    page.evaluate("""()=>{const b=[...document.querySelectorAll('#modal button')].find(b=>b.textContent==='CONFIRM DELIVERY');b.click();b.click();}""")
    after=state(page)
    assert after['economy']['sales']==before['economy']['sales']+1
    assert after['inv']['leaf']==before['inv']['leaf']-2
    assert after['honey']+cub(after,'fern')['honey']==before['honey']+cub(before,'fern')['honey']
    assert cub(after,'fern')['reservedInv']['leaf']==2 and cub(after,'fern')['reservedInv']['mouse']==1
    assert page.evaluate('LittleTradingPost.importSave(JSON.parse(LittleTradingPost.exportSave()))')
    assert state(page)['economy']==after['economy']
    page.screenshot(path=OUT/'reserved-delivery.png')
    print('PASS seeded: cancel, pause, double confirmation, reserved delivery and save roundtrip',flush=True)

    # Reloading/importing while an offer is pending abandons consent and preserves ownership.
    assert page.evaluate('(s)=>LittleTradingPost.importSave(s)',base)
    week.meet_customer(page,'fern');page.locator('#householdRequest').click()
    page.get_by_role('button',name='ASK FOR THIS OFFER',exact=True).click()
    pending=state(page);pending['inv']['leaf']=1
    assert page.evaluate('(s)=>LittleTradingPost.importSave(s)',pending)
    assert not page.locator('#modalBackdrop').evaluate("el=>el.classList.contains('open')")
    assert cub(state(page),'fern')['inv']==cub(pending,'fern')['inv']
    assert state(page)['economy']['requests']['fern']['status']=='open'
    corrupt=deepcopy(state(page));corrupt['economy']['requests']['fern']['amount']=999
    assert page.evaluate('(s)=>{try{LittleTradingPost.importSave(s);return false;}catch{return true;}}',corrupt)
    assert state(page)['economy']['requests']['fern']['amount']==2
    print('PASS seeded: interrupted offer has no transfer; corrupt economy rejected without progress loss',flush=True)

    assert page.evaluate('(s)=>LittleTradingPost.importSave(s)',base)
    week.meet_customer(page,'fern')
    page.get_by_role('button',name='Buy useful supplies with honey',exact=True).click()
    page.get_by_role('button',name='Nice stick · 2 honey',exact=True).click()
    before=state(page)
    page.get_by_role('button',name='CONFIRM PURCHASE',exact=True).click()
    assert state(page)['inv']['stick']==before['inv']['stick']+1
    assert state(page)['honey']==before['honey']-2
    assert cub(state(page),'fern')['honey']==cub(before,'fern')['honey']+2
    assert cub(state(page),'fern')['inv']['mouse']==1
    print('PASS seeded: honey purchase transfers owned goods and funds customer; sentimental mouse stays',flush=True)
    legacy=deepcopy(base);legacy['v5Quests']={'d1':{'accepted':True,'done':False,'npc':'fern','id':'berry'}}
    assert page.evaluate('(s)=>LittleTradingPost.importSave(s)',legacy)
    week.meet_customer(page,'fern')
    page.get_by_role('button',name='Deliver earlier promise: Berry',exact=True).click()
    assert state(page)['v5Quests']['d1']['done'] and state(page)['inv']['berry']==2
    assert page.evaluate('LittleTradingPost.importSave(JSON.parse(LittleTradingPost.exportSave()))')
    week.meet_customer(page,'fern')
    assert page.get_by_role('button',name='Deliver earlier promise: Berry',exact=True).count()==0
    page.get_by_role('button',name='SAY GOODBYE',exact=True).click()
    print('PASS seeded: earlier-save accepted promise remains deliverable exactly once',flush=True)
    # Rapid retargeting and cancellation go through actual canvas clicks.
    targets=deepcopy(base)
    for name,point in [('fern',[160,350]),('pebble',[660,350])]:
        cub(targets,name).update(location='den',worldPos=point,worldTarget=point,travelPlan=None,meetPlan=None)
    assert page.evaluate('(s)=>LittleTradingPost.importSave(s)',targets)
    click_world(page,160,350);click_world(page,660,350)
    page.locator('#cubChoices').get_by_role('button',name='Talk',exact=True).click()
    expect(page.locator('#modalTitle')).to_contain_text('Pebble')
    page.locator('#continueCubDialogue').click();page.get_by_role('button',name='SAY GOODBYE',exact=True).click()
    click_world(page,160,350);page.keyboard.press('Escape')
    page.wait_for_timeout(900)
    assert not page.locator('#modalBackdrop').evaluate("el=>el.classList.contains('open')")
    expect(page.locator('#toast')).to_contain_text('canceled')
    print('PASS seeded: rapid retarget opens only Pebble; Escape cancels a new approach',flush=True)
    crowd=deepcopy(base);crowd.update(location='post',playerPos=[315,373])
    for name,x in [('fern',220),('waffle',221)]:
        cub(crowd,name).update(location='post',worldPos=[x,373],worldTarget=[x,373],travelPlan=None,meetPlan=None,physicalIntent=None)
    assert page.evaluate('(s)=>LittleTradingPost.importSave(s)',crowd)
    page.wait_for_function("()=>{const n=LittleTradingPost.getState().npcs;const a=n.find(n=>n.id==='fern').worldPos,b=n.find(n=>n.id==='waffle').worldPos;return Math.hypot(a[0]-b[0],a[1]-b[1])>40;}")
    week.meet_customer(page,'waffle')
    expect(page.locator('#modalTitle')).to_contain_text('Waffle')
    page.screenshot(path=OUT/'crowded-save-separated.png')
    page.get_by_role('button',name='SAY GOODBYE',exact=True).click()
    print('PASS seeded: old one-pixel arrival crowd separates visibly and Waffle is selectable',flush=True)
    # A phone-width request is reachable and stays inside the viewport.
    page.set_viewport_size({'width':390,'height':844})
    edge=deepcopy(base);edge['playerPos']=[650,350]
    cub(edge,'fern').update(worldPos=[710,350],worldTarget=[710,350])
    assert page.evaluate('(s)=>LittleTradingPost.importSave(s)',edge)
    click_cub(page,'fern');page.locator('#householdRequest').click()
    page.screenshot(path=OUT/'phone-request.png')
    box=page.locator('#modal').bounding_box()
    assert box['x']>=0 and box['x']+box['width']<=391
    page.get_by_role('button',name='KEEP MY SUPPLIES',exact=True).click()
    page.locator('#economyPlans').click();page.screenshot(path=OUT/'phone-plans.png')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.get_by_role('button',name='BACK TO MY DAY',exact=True).click()
    print('PASS seeded: edge-of-scene phone conversation and scrolling plans fit 390px',flush=True)
    page.set_viewport_size({'width':1440,'height':900})
    upgrade=deepcopy(base);upgrade.update(location='post',playerPos=[193,360],phase=1)
    upgrade['inv']={'stick':5,'ribbon':2,'acorn':1,'button':1,'shell':1}
    assert page.evaluate('(s)=>LittleTradingPost.importSave(s)',upgrade)
    page.locator('#v5Build').click()
    page.locator('#upgrades button').filter(has_text='Hand-pulled wooden cart').click()
    canvas=page.locator('#v5Placement');box=canvas.bounding_box();scale=min(box['width']/768,box['height']/434)
    page.mouse.move(box['x']+(box['width']-768*scale)/2+450*scale,box['y']+(box['height']-434*scale)/2+220*scale)
    page.mouse.click(box['x']+(box['width']-768*scale)/2+450*scale,box['y']+(box['height']-434*scale)/2+220*scale)
    assert 'cart' in state(page)['upgrades'] and state(page)['inv']['stick']==3
    # Fourth trip is available only because the cart was physically built.
    ready=state(page);ready.update(location='woods',playerPos=[225,367],foraged=3,phase=1)
    assert page.evaluate('(s)=>LittleTradingPost.importSave(s)',ready)
    week.gather(page,'leaf')
    assert state(page)['foraged']==4
    page.screenshot(path=OUT/'cart-fourth-trip.png')
    print('PASS seeded: cart built with real materials and unlocks a fourth supply trip',flush=True)

def alternative(page,url):
    start(page,url);finish_pebble_objective(page)
    # Day one: help Fern, keeping the original stick for a later negotiated purchase.
    week.gather(page,'leaf',2);week.deliver(page,'fern');week.home_and_sleep(page)
    assert state(page)['day']==2
    # Day two: obtain ribbon by normal barter, not by requesting a test grant.
    holder=next((n for n in state(page)['npcs'] if n['inv'].get('ribbon',0)>0 and not n.get('reservedInv',{}).get('ribbon')),None)
    assert holder,'No publicly tradable ribbon this run'
    week.meet_customer(page,holder['id']);page.locator('#v5BarterOption').click()
    page.locator('#yourTrade button[title^="Nice stick:"]').click()
    page.locator('#theirTrade button[title^="Red ribbon:"]').click()
    page.locator('#tradeBtn').click()
    # If the owner wants a little more, revise the real offer with berries.
    if 'accepts' not in page.locator('#woodlandTradeStatus').inner_text():
        page.locator('#yourTrade button[title^="Berry:"]').click();page.locator('#tradeBtn').click()
    expect(page.locator('#woodlandTradeStatus')).to_contain_text('accepts')
    page.locator('#tradeBtn').click();page.keyboard.press('Escape')
    assert state(page)['inv'].get('ribbon',0)>0
    week.deliver(page,'fern');week.home_and_sleep(page)
    assert state(page)['economy']['projects']['fern']>=2
    page.screenshot(path=OUT/'fern-finished-pouch.png')
    # Day three: deliberately search rather than fulfill another household request.
    travel(page,'trail');before=state(page)['totalFound'];click_world(page,290,350)
    page.wait_for_function('before=>LittleTradingPost.getState().totalFound>before',arg=before)
    found=state(page)['dayAdventure']
    assert found['day']==3
    week.home_and_sleep(page)
    assert state(page)['day']==4 and not state(page)['dead']
    print('PASS alternative unseeded days 1–3: family pouch, negotiated ribbon, treasure search, normal care and morning four',flush=True)
    (OUT/'alternative-result.json').write_text(__import__('json').dumps({'find':found,'economy':state(page)['economy']},indent=2),encoding='utf-8')

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--chrome',action='store_true');args=parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT))) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start();browser=p.chromium.launch(channel='chrome' if args.chrome else None)
        try:
            for name,run in [('seeded',seeded_transactions),('alternative',alternative)]:
                context=browser.new_context(viewport={'width':1440,'height':900});context.tracing.start(screenshots=True,snapshots=True);page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                try:
                    run(page,f'http://127.0.0.1:{server.server_port}/');assert not errors,errors
                finally:
                    page.screenshot(path=OUT/(name+'-last.png'));context.tracing.stop(path=OUT/(name+'.zip'));context.close()
        finally:browser.close();server.shutdown()
