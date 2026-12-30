import sys,time; sys.path.insert(0,__import__('os').path.dirname(__file__))
from bot import *; from playwright.sync_api import sync_playwright
random.seed(11); U='http://localhost:3000/paoyao'
def ok(c,m): print('PASS' if c else 'FAIL',m,flush=True)
def wait(p,t,ms=12000): p.pg.get_by_text(t).first.wait_for(timeout=ms)
def shot(p,n): p.pg.screenshot(path=f'/tmp/paoyao_b_{n}.png')
def dealt(p): p.pg.wait_for_function("document.querySelector('[data-testid=self]')&&!document.body.innerText.includes('Dealing')",timeout=40000)
def add(p,label): p.pg.get_by_text('+ Add bot').first.click(); p.pg.get_by_role('button',name=label,exact=True).click(); p.pg.wait_for_timeout(300)
def game(ps,until=None,limit=240):
    """humans move, bots move themselves"""
    t=time.time(); n=0; gaps=[]; last=None; lt=time.time()
    while time.time()-t<limit:
        ps[0].pg.wait_for_timeout(25)
        if any(p.end for p in ps): return n,gaps
        st=ps[0].st; key=json.dumps([st['currentTurnPlayerId'],st['tableState'],[s['cardCount'] for s in st['playerStates']]])
        if key!=last:
            cur=next(s for s in st['playerStates'] if s['playerId']==st['currentTurnPlayerId'])
            if last and lastbot: gaps.append(time.time()-lt)
            last=key; lt=time.time(); lastbot=cur['botLevel']
        if until and until(n): return n,gaps
        me=next((p for p in ps if p.id==st['currentTurnPlayerId']),None)
        if me:
            me.pg.wait_for_timeout(60)
            if any(p.end for p in ps): return n,gaps
            before=json.dumps(me.st); me.move(); n+=1
            for _ in range(80):
                me.pg.wait_for_timeout(25)
                if json.dumps(me.st)!=before: break
            else: raise Exception(f'stuck {me.name} {me.errs[-2:]}')
    raise Exception('game too long')
with sync_playwright() as pw:
    b=pw.chromium.launch()
    # one human, normal speed
    j=Pl(b,'Junan',U); j.join(); wait(j,'Waiting for 3'); j.pg.get_by_text('+ Add bot').first.click(); j.pg.wait_for_timeout(200); shot(j,'pick')
    j.pg.get_by_role('button',name='Expert',exact=True).click(); wait(j,'Expert ·'); j.pg.get_by_role('button',name='Remove').click(); wait(j,'Waiting for 3'); ok(1,'add and remove a bot')
    add(j,'Expert'); add(j,'Regular'); shot(j,'wait'); add(j,'Beginner'); dealt(j)
    names=[s['playerName'] for s in j.st['playerStates']]; ok(sum(1 for s in j.st['playerStates'] if s['botLevel'])==3,f'solo table {names}')
    done=[0]
    def u(n):
        if n==6 and not done[0]: done[0]=1; shot(j,'solo')
    n,g=game([j],u,400); g=[x for x in g if x<30]; ok(max(g)<3.5 and min(g)>.8,f'bot pace {min(g):.1f}-{max(g):.1f}s'); print('solo: my moves',n,j.end)
    j.pg.wait_for_timeout(500); shot(j,'end'); j.end=None; j.pg.get_by_text('Play again').click(); wait(j,'Dealing'); ok(1,'one click starts the rematch')
    j.pg.close(); time.sleep(6)
    F=U+'?fast=1'
    # two humans + takeover by button
    j=Pl(b,'Junan',F); j.join(); add(j,'Regular')
    x=Pl(b,[n for n in names if n!='Junan'][0],F); botname=j.pg.evaluate("document.body.innerText"); 
    a=Pl(b,'Alice',F); a.join(); a.pg.wait_for_timeout(400); add(a,'Expert'); dealt(j); dealt(a)
    ok([bool(s['botLevel']) for s in j.st['playerStates']]==[False,True,False,True],'two humans as partners, two bots')
    game([j,a],lambda n:n>=8); left=next(s['cardCount'] for s in j.st['playerStates'] if s['playerId']==a.id); aid=a.id
    a.ctx.close(); wait(j,'Let a bot play now'); shot(j,'gone'); j.pg.get_by_text('Let a bot play now').click(); j.pg.wait_for_timeout(300)
    s=next(s for s in j.st['playerStates'] if s['playerId']==aid); ok(s['standIn'] and s['botLevel']=='REGULAR','bot stands in for Alice')
    game([j],lambda n:n>=2)
    if not j.end:
        a=Pl(b,'Alice',F); a.join(); dealt(a); a.pg.wait_for_timeout(400); s=next(s for s in j.st['playerStates'] if s['playerId']==aid)
        ok(a.id==aid and not s['botLevel'] and a.hand().count()==s['cardCount'],'Alice returns to her own seat and cards')
        n,_=game([j,a]); print('two humans done',j.end)
    j.pg.get_by_role('button',name='Leave').click(); wait(a,'Junan left'); ok(1,'Leave closes the table')
    # three humans, automatic takeover, everyone leaves
    ps=[Pl(b,n,F) for n in ('Junan','Alice','Bob')]
    for p in ps: p.join()
    ps[0].pg.wait_for_timeout(400); add(ps[1],'Beginner'); [dealt(p) for p in ps]
    game(ps,lambda n:n>=6); ps[2].ctx.close(); ps[0].pg.wait_for_function("document.body.innerText.includes('🤖\\n')||true")
    ps[0].pg.wait_for_timeout(8000); s=[s for s in ps[0].st['playerStates'] if s['standIn']]; ok(len(s)==1,'automatic takeover after the timeout')
    n,_=game(ps[:2]); print('three humans done',ps[0].end)
    for p in ps[:2]: p.ctx.close()
    time.sleep(6); j=Pl(b,'Junan',F); j.join(); wait(j,'Waiting for 3'); ok(1,'room free after all humans left')
    add(j,'Expert'); nm=j.pg.evaluate("[...document.querySelectorAll('.truncate')].map(e=>e.innerText)"); bn=[n for n in nm if n!='Junan'][0]
    x=Pl(b,bn,F); x.join(); wait(x,'already called'); ok(1,f"can't take a bot's seat by using its name ({bn})")
    j.ctx.close(); time.sleep(1); x.pg.fill('input','Eve'); x.pg.click('button:has-text("Join")'); wait(x,'Waiting for 3'); ok(1,'bots do not wait alone')
    for p in (j,a,x): 
        if p.log: print('ERRORS',p.name,p.log)
