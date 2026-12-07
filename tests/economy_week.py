"""Seven unseeded days through ordinary controls; separate seeded transaction cases.
State reads are observations. Main replay never imports, edits storage, or calls dev hooks.
"""
from ribbon_mouse import *
import json

OUT=ROOT/'test-results'/'v51'/'economy-week'
OUT.mkdir(parents=True,exist_ok=True)

def go_ground(page,x,y):
    # These supply approaches follow the clear southern path. A fixed ground
    # click may legitimately hit a roaming cub, so use ordinary movement keys.
    for axis,target,positive,negative in [(1,y,'s','w'),(0,x,'d','a')]:
        current=state(page)['playerPos'][axis]
        if abs(current-target)<7:continue
        key=positive if target>current else negative
        page.keyboard.down(key)
        try:
            page.wait_for_function('(a)=>{const v=LittleTradingPost.getState().playerPos[a.axis];return a.increasing?v>=a.target-5:v<=a.target+5;}',arg={'axis':axis,'target':target,'increasing':target>current})
        finally:page.keyboard.up(key)

def gather(page,item,times=1):
    if item in ('berry','leaf'): location,point='woods',(225,367)
    elif item in ('stick','wood','acorn'): location,point='woods',(535,365)
    else: location,point='river',(150,350)
    if state(page)['location']!=location:travel(page,location)
    go_ground(page,*point)
    for _ in range(times):
        before=state(page)['inv'].get(item,0)
        page.locator('#economyGather').click()
        names={'berry':'Berry','leaf':'Big leaf','stick':'Nice stick','wood':'Wood plank','acorn':'Acorn cap','freshfish':'Fresh fish'}
        # Item names come from the actual rendered choices, not a test inventory grant.
        buttons=page.locator('#modal button')
        options=buttons.all_text_contents()
        target=next((b for b in options if b.lower().startswith('gather ') and names[item].lower() in b.lower()),None)
        if not target:raise AssertionError((item,options))
        page.get_by_role('button',name=target,exact=True).click()
        assert state(page)['inv'].get(item,0)==before+1

def meet_customer(page,name):
    for _ in range(6):
        page.wait_for_function("id=>!LittleTradingPost.getState().npcs.find(n=>n.id===id).travelPlan",arg=name,timeout=60000)
        n=cub(state(page),name)
        if state(page)['location']!=n['location']:travel(page,n['location'])
        n=cub(state(page),name)
        if not n.get('travelPlan') and n['location']==state(page)['location']:
            for attempt in range(5):
                n=cub(state(page),name)
                click_world(page,*n['worldPos'])
                expect(page.locator('#cubChoices')).to_be_visible(timeout=15000)
                if page.locator('#cubChoices').get_attribute('data-cub')!=name:
                    continue
                page.locator('#cubChoices').get_by_role('button',name='Talk',exact=True).click()
                page.locator('#continueCubDialogue').click()
                expect(page.locator('#modalTitle')).to_contain_text(n['name'])
                return
            raise AssertionError('Could not target '+name+' among nearby cubs')
    raise AssertionError('Could not catch up with '+name)

def deliver(page,name):
    meet_customer(page,name)
    page.locator('#householdRequest').click()
    page.get_by_role('button',name='ASK FOR THIS OFFER',exact=True).click()
    before=state(page)
    page.screenshot(path=OUT/f"day-{before['day']}-offer.png")
    page.get_by_role('button',name='CONFIRM DELIVERY',exact=True).click()
    after=state(page)
    assert after['economy']['requests'][name]['status']=='delivered'
    assert after['economy']['sales']==before['economy']['sales']+1
    page.screenshot(path=OUT/f"day-{after['day']}-handoff.png")
    return after['economy']['requests'][name]['purpose']

def home_and_sleep(page):
    if state(page)['location']!='den':travel(page,'den')
    click_world(page,563,242)
    page.get_by_role('button',name='Talk about our little trading post',exact=True).click()
    page.screenshot(path=OUT/f"day-{state(page)['day']}-home.png")
    home=page.locator('#modalBody').inner_text()
    page.get_by_role('button',name='BACK TO THE DEN',exact=True).click()
    click_world(page,563,242)
    page.locator('#familyWater').click()
    # Eat from Mama's actual food pile; no test needs refill.
    for _ in range(2):
        before=state(page)['needs']['food']
        click_world(page,217,273)
        page.wait_for_function('before=>LittleTradingPost.getState().needs.food>before || LittleTradingPost.getState().needs.food>=96',arg=before)
    if state(page)['playerPos'][1]<350:
        page.keyboard.down('s');page.wait_for_function('LittleTradingPost.getState().playerPos[1]>=350');page.keyboard.up('s')
    if state(page)['playerPos'][0]<405:
        page.keyboard.down('d');page.wait_for_function('LittleTradingPost.getState().playerPos[0]>=405');page.keyboard.up('d')
    page.locator('#v5Rest').click()
    day=state(page)['day']
    page.get_by_role('button',name='CURL UP AND SLEEP',exact=True).click()
    if state(page)['day']==day:
        page.get_by_role('button',name='Stay close to Pebble',exact=True).click()
        page.get_by_role('button',name='CURL UP AND SLEEP',exact=True).click()
    assert state(page)['day']==day+1
    return home

def replay(page,url):
    start(page,url)
    finish_pebble_objective(page)
    records=[]
    goals=[('fern','leaf',2),('pebble','stick',2),('waffle','berry',2),('moss','wood',1),('juniper','stick',2),('pebble','freshfish',1),('sprout','acorn',2)]
    for day,(customer,item,amount) in enumerate(goals,1):
        assert state(page)['day']==day
        # A cub may have solved an earlier need independently overnight. Read
        # the actual posted request instead of assuming a scripted seven-day list.
        requests=state(page)['economy']['requests']
        request=requests[customer]
        if request['item'] not in ('leaf','stick','berry','wood','freshfish','acorn'):
            customer,request=next((key,r) for key,r in requests.items() if r['status']=='open' and r['item'] in ('leaf','stick','berry','wood','freshfish','acorn'))
        item,amount=request['item'],request['amount']
        page.locator('#economyPlans').click()
        information=page.locator('#modalBody').inner_text()
        page.get_by_role('button',name='BACK TO MY DAY',exact=True).click()
        if day==4 and item=='wood':
            gather(page,'stick',2)
            travel(page,'post')
            page.locator('#v5Build').click()
            page.locator('#recipes button').filter(has_text='Split wooden planks').click()
            page.locator('.v5PanelClose').click()
            assert state(page)['inv'].get('wood',0)>=2
        else:gather(page,item,amount)
        if day==1:
            travel(page,'post')
            page.locator('#v5Bag').click()
            page.get_by_role('button',name='CLOSE BAG',exact=True).click()
            click_cub(page,'fern')
            page.locator('#v5BarterOption').click()
            page.locator('#yourTrade button[title^="Nice stick:"]').click()
            page.locator('#theirTrade button[title^="Berry:"]').click()
            page.locator('#tradeBtn').click();page.locator('#tradeBtn').click()
            page.keyboard.press('Escape')
            assert state(page)['tutorial']['completed']
        purpose=deliver(page,customer)
        home=home_and_sleep(page)
        assert state(page)['economy']['projects'].get(customer,0)>0
        records.append({'day':day,'information':information,'goal':f'{customer}: {amount} {item} to {purpose}',
                        'choice':'Used limited daily gathering trips for a customer instead of a treasure search.',
                        'home':home,'nextMorning':state(page)['economy']['entries'][:5],
                        'needs':state(page)['needs'],'honey':state(page)['honey']})
        print(f'PASS day {day}: {customer}, {item}, next-morning use; honey={state(page)["honey"]}',flush=True)
    page.locator('#economyPlans').click()
    page.screenshot(path=OUT/'morning-eight.png')
    page.get_by_role('button',name='BACK TO MY DAY',exact=True).click()
    # Export is a read-only observation; real reload uses the player's Continue button.
    exported=page.evaluate('LittleTradingPost.exportSave()')
    (OUT/'morning-eight-save.json').write_text(exported,encoding='utf-8')
    before=state(page)
    page.reload();page.locator('#v5Continue').click()
    assert state(page)['economy']==before['economy']
    (OUT/'seven-day-record.json').write_text(json.dumps(records,indent=2,ensure_ascii=False),encoding='utf-8')

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--chrome',action='store_true');args=parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT))) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(channel='chrome' if args.chrome else None)
        context=browser.new_context(viewport={'width':1440,'height':900});context.tracing.start(screenshots=True,snapshots=True)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        try:
            replay(page,f'http://127.0.0.1:{server.server_port}/')
            assert not errors,errors
        finally:
            page.screenshot(path=OUT/'last-screen.png')
            context.tracing.stop(path=OUT/'seven-days.zip');browser.close();server.shutdown()
