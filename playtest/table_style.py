"""Tries every table color, alone against three bots, and saves screenshots to /tmp/paoyao_style_*.png."""
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from bot import *; from playwright.sync_api import sync_playwright
def ok(c,m): print('PASS' if c else 'FAIL',m,flush=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(); j=Pl(b,'Junan','http://localhost:3000/paoyao?fast=1',1280,720); p=j.pg
    var=lambda n:p.evaluate(f"getComputedStyle(document.documentElement).getPropertyValue('{n}')").strip()
    ok(var('--table')=='#16a34a','green by default'); j.join(); p.get_by_text('Waiting for 3').wait_for()
    p.get_by_label('Table color').click(); p.get_by_role('button',name='Pink').click(); p.get_by_role('button',name='Stripes').click(); p.wait_for_timeout(200)
    p.screenshot(path='/tmp/paoyao_style_wait.png'); p.get_by_text('Done').click()
    for _ in range(3):
        p.get_by_text('+ Add bot').first.click(); p.get_by_role('button',name='Regular',exact=True).click(); p.wait_for_timeout(300)
    p.wait_for_function("document.querySelector('[data-testid=self]')&&!document.body.innerText.includes('Dealing')",timeout=30000); p.wait_for_timeout(600)
    j.move(); p.wait_for_timeout(900)
    p.get_by_label('Table color').click()
    for c,s in (('Green','Plain'),('Pink','Stripes'),('Ocean','Dots'),('Purple','Stripes'),('Gray','Dots')):
        p.get_by_role('button',name=c,exact=True).click(); p.get_by_role('button',name=s,exact=True).click(); p.wait_for_timeout(250)
        if c!='Pink': p.get_by_text('Done').click()
        p.screenshot(path=f'/tmp/paoyao_style_{c}.png')
        if c!='Pink': p.get_by_label('Table color').click()
    p.reload(); p.get_by_test_id('self').wait_for(); ok(var('--table')=='#78716c','choice survives a refresh'); 
    o=Pl(b,'Other','http://localhost:3000/paoyao'); ok(o.pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--table')").strip()=='#16a34a',"other players keep their own color")
    ok(not j.log,f'no page errors {j.log}')
