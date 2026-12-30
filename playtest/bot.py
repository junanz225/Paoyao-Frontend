"""Plays real UI games: 4 browser contexts, state read from WS frames, moves made by clicking."""
import json,random,math,itertools
from collections import defaultdict
O=['4','5','6','7','8','9','10','jack','queen','king','ace','2','3']
def rk(c): return 13 if c=='black_joker' else 14 if c=='red_joker' else O.index(c.split('_')[0])
def groups(h):
    g=defaultdict(list)
    for c in h: g[rk(c)].append(c)
    return g
def classify(cs):
    r=sorted(map(rk,cs)); n=len(r)
    if n==0: return None
    if n==1: return ('S',1,r[0])
    if all(x>=13 for x in r): return ('B',math.floor(sum(1.5 if x==13 else 2.5 for x in r)+.5),13)
    if r.count(10)==1 and r.count(0)==n-1 and n>=3: return ('B',2*(n-1),14)
    if len(set(r))==1: return ('P',2,r[0]) if n==2 else ('B',n,r[0])
    if max(r)<=10:
        if n>=3 and r==list(range(r[0],r[0]+n)): return ('T',n,r[-1])
        if n>=6 and n%2==0 and r[::2]==r[1::2] and r[::2]==list(range(r[0],r[0]+n//2)): return ('D',n//2,r[-1])
    return None
def beats(t,p):
    if t is None: return True
    if p[0]=='B': return (p[1:]>t[1:]) if t[0]=='B' else (p[1]>=4 if t[0]=='D' else True)
    if t[0]=='B': return False
    ok=p[0]==t[0] or (t[0]=='T' and p[0]=='D')
    return ok and p[1]==t[1] and p[2]>t[2]
def cands(h):
    g=groups(h); out=[]
    for r,cs in g.items():
        out.append(cs[:1])
        if r<13 and len(cs)>=2: out.append(cs[:2])
        if r<13 and len(cs)>=3: out.append(cs)
    for w in (1,2):
        for a in range(0,9):
            b=a
            while b<=10 and len(g.get(b,[]))>=w:
                b+=1
                if b-a>=3: out.append([c for x in range(a,b) for c in g[x][:w]])
    j=[c for c in h if 'joker' in c]
    if len(j)>=2: out.append(j)
    if g.get(10) and len(g.get(0,[]))>=2: out.append(g[10][:1]+g[0])
    return out
def choose(h,table):
    t=classify(table) if table else None
    L=[(classify(c),c) for c in cands(h)]
    L=[x for x in L if x[0] and beats(t,x[0])]
    if not L: return None
    if t is None:
        n=[x for x in L if x[0][0]!='B'] or L
        n.sort(key=lambda x:(-len(x[1]),x[0][2])); return n[0][1]
    n=[x for x in L if x[0][0]!='B']
    if n: return min(n,key=lambda x:x[0][2])[1]
    return min(L,key=lambda x:x[0][1:])[1] if random.random()<.5 else None
class Pl:
    def __init__(s,b,name,url,w=1440,h=800):
        s.name=name;s.ctx=b.new_context(viewport=dict(width=w,height=h));s.pg=s.ctx.new_page()
        s.st=None;s.end=None;s.id=None;s.errs=[];s.log=[];s.msgs=[];s.url=url
        s.pg.on('websocket',s.ws);s.pg.on('pageerror',lambda e:s.log.append(str(e)))
        s.pg.goto(url)
    def ws(s,w):
        if '9090' in w.url: w.on('framereceived',s.fr)
    def fr(s,d):
        m=json.loads(d);t,p=m['type'],m.get('payload');s.msgs.append(t)
        if t=='joined': s.id=p['playerId']
        if t=='game_state': s.st=p
        if t=='game_start': s.end=None
        if t=='game_end': s.end=p
        if t=='error': s.errs.append(p)
    def join(s): s.pg.fill('input',s.name); s.pg.click('button:has-text("Join")'); s.pg.wait_for_timeout(400)
    def hand(s): return s.pg.locator('[data-testid=self] img')
    def move(s):
        n=s.hand(); names=n.evaluate_all('e=>e.map(x=>x.alt)')
        c=choose(names,s.st['tableState']['cards'])
        if c is None: s.pg.get_by_role('button',name='Pass',exact=True).click(timeout=4000); return 'pass'
        used=set()
        for x in c:
            i=next(i for i,a in enumerate(names) if a==x and i not in used); used.add(i)
            n.nth(i).click(position=dict(x=8,y=110),timeout=4000)
        s.pg.get_by_role('button',name='Play',exact=True).click(timeout=4000); return c
def play(ps,hook=None,limit=600):
    for k in range(limit):
        ps[0].pg.wait_for_timeout(20)
        if any(p.end for p in ps): return k
        cur=ps[0].st['currentTurnPlayerId']; p=next(x for x in ps if x.id==cur)
        before=json.dumps(ps[0].st); ne=len(p.errs)
        m=p.move()
        for _ in range(60):
            ps[0].pg.wait_for_timeout(50)
            p.pg.wait_for_timeout(10)
            if json.dumps(ps[0].st)!=before or ps[0].end: break
        else: raise Exception(f'stuck move {k} {p.name} {m} table={p.st["tableState"]} errs={p.errs[ne:]}')
        ps[0].pg.wait_for_timeout(40)
        if hook: hook(k,ps,p,m)
    raise Exception('limit')
