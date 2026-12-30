import sys,time; sys.path.insert(0,__import__('os').path.dirname(__file__))
from bot import *; from playwright.sync_api import sync_playwright
random.seed(7); U='http://localhost:3000/paoyao'
def ok(c,m): print('PASS' if c else 'FAIL',m,flush=True)
def shot(p,n): p.pg.screenshot(path=f'/tmp/paoyao_{n}.png')
def wait(p,t,ms=8000): p.pg.get_by_text(t).first.wait_for(timeout=ms)
def dealt(ps,ms=30000):
    for p in ps: p.pg.wait_for_function("!document.body.innerText.includes('Dealing')",timeout=ms)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    ps=[Pl(b,n,U) for n in ['Junan','Alice','Bob','Carol']]
    shot(ps[0],'join')
    for p in ps[:3]: p.join()
    ps[0].pg.wait_for_timeout(500); shot(ps[1],'waiting')
    d=Pl(b,'Alice',U); d.join(); wait(d,'already here'); ok(1,'duplicate name rejected'); 
    ps[1].pg.reload(); wait(ps[1],'Waiting for 1'); ok(1,'refresh in waiting room rejoins')
    t0=time.time(); ps[3].join(); wait(ps[0],'Dealing'); ps[0].pg.wait_for_timeout(9000); shot(ps[0],'dealing')
    n=ps[0].hand().count(); ok(8<=n<=16,f'mid-deal cards {n}')
    ps[2].pg.reload(); wait(ps[2],'Dealing'); a,c=ps[2].hand().count(),ps[0].hand().count(); ok(abs(a-c)<=2,f'refresh mid-deal in step {a}/{c}')
    f=Pl(b,'Eve',U); f.join(); wait(f,'room is full'); shot(f,'full'); ok(1,'fifth player told room is full')
    dealt(ps); print('deal took %.1fs'%(time.time()-t0)); ok(all(p.hand().count()==27 for p in ps),'27 each')
    R=[rk(c) for c in ps[0].hand().evaluate_all('e=>e.map(x=>x.alt)')]; ok(R==sorted(R),'hand is sorted')
    for i in (0,1,2): ps[0].hand().nth(i).click(position=dict(x=8,y=110))
    ps[0].pg.wait_for_timeout(400); shot(ps[0],'picked')
    for i in (0,1,2): ps[0].hand().nth(i).click(position=dict(x=8,y=110))
    boom=[0]
    def hook(k,ps,p,m):
        t=ps[0].st['tableState']
        if t['bombTier']>=5 and not boom[0]: boom[0]=1; ps[0].pg.wait_for_timeout(150); shot(ps[0],'boom')
        if k==12: shot(ps[0],'mid')
        if k in (25,40):
            q=ps[k%4]; h=q.hand().count(); q.pg.reload(); q.pg.get_by_test_id('self').wait_for(); q.pg.wait_for_timeout(600)
            ok(q.hand().count()==h and q.st['teamScores']==ps[(k+1)%4].st['teamScores'],f'refresh mid-game: {h} cards, scores {q.st["teamScores"]}')
            tx=q.pg.inner_text('body'); ok(all(f': {v}' in tx for v in q.st['teamScores'].values()),'score shown after refresh')
    first=[]
    def hk(k,ps,p,m):
        hook(k,ps,p,m)
        for s in ps[0].st['playerStates']:
            if s['cardCount']==0 and s['playerId'] not in first: first.append(s['playerId'])
    print('game1 moves',play(ps,hk),ps[0].end); ps[0].pg.wait_for_timeout(500)
    ids=[p.id for p in ps]
    ps[0].pg.get_by_text('Play again').click(); ps[1].pg.get_by_text('Play again').click(); ps[2].pg.wait_for_timeout(300); shot(ps[2],'end')
    for p in ps[2:]: p.pg.get_by_text('Play again').click()
    wait(ps[0],'Dealing'); ok([p.id for p in ps]==ids and ps[0].st['teamScores']=={'0':0,'1':0},'rematch keeps seats, scores 0')
    ok(ps[0].st['currentTurnPlayerId']==(first[0] if first else ids[0]),f'rematch leader is first out')
    dealt(ps); print('game2 moves',play(ps),ps[0].end)
    ps[0].pg.get_by_text('Play again').click(); ps[3].pg.get_by_role('button',name='Leave').click()
    for p in ps: wait(p,'Carol left')
    ok(1,'one Leave closes room for all'); shot(ps[0],'closed')
    f.pg.goto(U+'?fast=1'); f.join(); wait(f,'Waiting for 3'); ok(1,'fifth player can join afterwards')
    for p in ps[:3]: p.join()
    ps3=[f]+ps[:3]; dealt(ps3,8000); t=play(ps3); print('game3 (new group, fast) moves',t,f.end)
    for p in ps+[d,f]:
        if p.errs or p.log: print('ERRS',p.name,p.errs,p.log)
