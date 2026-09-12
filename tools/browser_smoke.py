from pathlib import Path
import argparse
BASE = Path(__file__).resolve().parents[1]
NAMES = ['01-wiiu-desktop','02-pc-second-screen','03-direct-gamepad','04-browser-gamepad','05-wiiu-dualscreen','06-three-screen-game','07-xdy4800-linux-lab','08-xdy4800-ai-dictionary']
ROOT = BASE if (BASE/NAMES[0]).exists() else BASE.parent
DEFAULT = [1,2,3,4,5,6,8] if ROOT == BASE else [NAMES.index(BASE.name)+1]
def put(path,text):
 path=Path(path);path.parent.mkdir(parents=True,exist_ok=True);path.write_text(text,encoding='utf-8')
from playwright.sync_api import sync_playwright,expect
import subprocess,os,time,json,urllib.request,traceback,sys
TOKEN='cloud-test-only-not-a-user-secret-20260912'
processes=[];logs=[];results=[]
def query(port,path,token=TOKEN,data=None):
 req=urllib.request.Request(f'http://127.0.0.1:{port}{path}',data=None if data is None else json.dumps(data).encode(),headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'})
 with urllib.request.urlopen(req,timeout=5)as r:return json.loads(r.read())
def start(i):
 p=ROOT/NAMES[i-1];env={**os.environ,'LAB_TOKEN':TOKEN,'PORT':str(4100+i),'HOST':'127.0.0.1'}
 f=(p/'verification/local-server-smoke.log').open('w');logs.append(f)
 proc=subprocess.Popen(['node','src/server.mjs'],cwd=p,env=env,stdout=f,stderr=f);processes.append(proc)
 for _ in range(50):
  try:urllib.request.urlopen(f'http://127.0.0.1:{4100+i}/',timeout=.5);break
  except Exception:time.sleep(.05)
 else:raise RuntimeError(f'server {i} did not start')
def run_one(i,fn,browser):
 ctx=browser.new_context(viewport={'width':1280,'height':1000});errors=[];ctx.on('page',lambda pg:pg.on('pageerror',lambda e:errors.append(str(e))))
 try:
  fn(ctx);assert not errors,errors;results.append({'project':NAMES[i-1],'status':'PASS','browser':browser.version,'scenario':fn.__doc__})
 except Exception as e:
  results.append({'project':NAMES[i-1],'status':('BLOCKED_ENVIRONMENT' if 'ERR_BLOCKED_BY_ADMINISTRATOR' in str(e) else 'FAIL'),'error':str(e),'traceback':traceback.format_exc()});print(traceback.format_exc())
 finally:ctx.close()
def openpage(ctx,i,url=None):
 pg=ctx.new_page();pg.goto(url or f'http://127.0.0.1:{4100+i}/#token={TOKEN}');expect(pg.locator('#connection')).to_have_text('接続済み');return pg

def p1(ctx):
 """UI profile generation, coordinate mapping and 20 HTTP round-trip measurements."""
 pg=openpage(ctx,1);pg.locator('#host').fill('192.168.2.42');pg.locator('#app').fill('Lab Desktop');pg.locator('#save').click();expect(pg.locator('#config')).to_contain_text('host = 192.168.2.42');pg.locator('#pad').click(position={'x':200,'y':120});expect(pg.locator('#pointer')).to_contain_text('browser-test-only');pg.locator('#measure').click();expect(pg.locator('#metrics')).to_contain_text('"count": 20');pg.screenshot(path=str(ROOT/NAMES[0]/'verification/local-ui.png'),full_page=True)
def p2(ctx):
 """Two separate browser pages: damage on game view, heal and waypoint from companion."""
 game=openpage(ctx,2,f'http://127.0.0.1:4102/?view=game#token={TOKEN}');pad=openpage(ctx,2,f'http://127.0.0.1:4102/?view=companion#token={TOKEN}');game.locator('#damage').click();expect(pad.locator('#stats')).to_contain_text('HP 75');pad.locator('#heal').click();expect(game.locator('#stats')).to_contain_text('HP 100');pad.locator('#map').click(position={'x':160,'y':100});assert query(4102,'/api/state')['waypoint']['x']<.5;pad.screenshot(path=str(ROOT/NAMES[1]/'verification/local-ui.png'),full_page=True)
def p3(ctx):
 """Browser simulated button/touch input and fail-closed radio checklist."""
 pg=openpage(ctx,3);pg.locator('#a').hover();pg.mouse.down();pg.wait_for_timeout(180);assert query(4103,'/api/input')['input']['buttons']==['A'];pg.mouse.up();pg.wait_for_timeout(180);assert query(4103,'/api/input')['input']['buttons']==[];pg.locator('#check').click();expect(pg.locator('#gates')).to_contain_text('NOT_CONNECTED');pg.screenshot(path=str(ROOT/NAMES[2]/'verification/local-ui.png'),full_page=True)
def p4(ctx):
 """Actual local WebRTC video exchange between two Chromium pages; DataChannel A/touch return path; release on close. No Wii U radio."""
 producer=openpage(ctx,4);viewer_url=producer.locator('#viewer-url').get_attribute('href');assert viewer_url and '#token='in viewer_url;viewer=openpage(ctx,4,viewer_url);producer.locator('#synthetic').click();viewer.wait_for_function('document.querySelector("#remote").videoWidth === 854',timeout=12000);viewer.wait_for_function('document.querySelector("#remote").getVideoPlaybackQuality().totalVideoFrames >= 6',timeout=10000)
 viewer.locator('[data-button="A"]').hover();viewer.mouse.down();producer.wait_for_function('JSON.parse(document.querySelector("#input-state").textContent).buttons.includes("A")',timeout=5000);assert query(4104,'/api/input')['input']['buttons']==['A'];viewer.mouse.up();viewer.wait_for_timeout(200);assert query(4104,'/api/input')['input']['buttons']==[]
 viewer.locator('#remote').hover(position={'x':150,'y':100});viewer.mouse.down();producer.wait_for_function('JSON.parse(document.querySelector("#input-state").textContent).touch.down === true');viewer.mouse.up();viewer.screenshot(path=str(ROOT/NAMES[3]/'verification/local-ui.png'),full_page=True)
 quality=viewer.locator('#remote').evaluate('(v)=>({videoWidth:v.videoWidth,videoHeight:v.videoHeight,decodedFrames:v.getVideoPlaybackQuality().totalVideoFrames})');put(ROOT/NAMES[3]/'verification/local-webrtc-observation.json',json.dumps(quality,indent=2));viewer.close();producer.wait_for_timeout(450);assert query(4104,'/api/input')['input']['stale']
def p5(ctx):
 """Browser touch→server WASM (same native C core)→two canvases; fast tap release regression."""
 pg=openpage(ctx,5);pg.locator('#pad').click(position={'x':200,'y':150});pg.wait_for_timeout(200);s=query(4105,'/api/state');assert s['presses']==1 and not s['down'],s;pg.locator('#pad').click(position={'x':250,'y':170});pg.wait_for_timeout(200);s=query(4105,'/api/state');assert s['presses']==2 and not s['down'],s;pg.screenshot(path=str(ROOT/NAMES[4]/'verification/local-ui.png'),full_page=True)
def p6(ctx):
 """Three role-separated browser pages, hidden clue isolation, correct selections→win."""
 admin=openpage(ctx,6);tokens=query(4106,'/api/session')['tokens'];tv=openpage(ctx,6,f'http://127.0.0.1:4106/#token={tokens["tv"]}');gp=openpage(ctx,6,f'http://127.0.0.1:4106/#token={tokens["gamepad"]}');phone=openpage(ctx,6,f'http://127.0.0.1:4106/#token={tokens["phone"]}');s=query(4106,'/api/state',tokens['tv']);assert 'clueCol'not in s and 'clueRow'not in s and 'reveal'not in s
 col=query(4106,'/api/state',tokens['gamepad'])['clueCol'];row=query(4106,'/api/state',tokens['phone'])['clueRow'];gp.locator('#choices button').nth(col).click();phone.locator('#choices button').nth(row).click();gp.locator('#confirm').click();phone.locator('#confirm').click();expect(tv.locator('#state')).to_contain_text('"phase": "won"');tv.screenshot(path=str(ROOT/NAMES[5]/'verification/local-ui.png'),full_page=True)
def p8(ctx):
 """Dictionary lexical retrieval and generated UTF-16LE+BOM download. No model/hardware execution."""
 pg=openpage(ctx,8);pg.locator('#search').click();expect(pg.locator('#answer')).to_contain_text('Hash Join');expect(pg.locator('#backend')).to_contain_text('retrieval-only');pg.screenshot(path=str(ROOT/NAMES[7]/'verification/local-ui.png'),full_page=True)
 with pg.expect_download() as info:pg.locator('#export').click()
 target=ROOT/NAMES[7]/'verification/local-sample-dictionary.txt';info.value.save_as(target);data=target.read_bytes();assert data.startswith(b'\xff\xfe')and'Hash Join'in data.decode('utf-16');pg.locator('#query').fill('quantumflamingo_xyz987');pg.locator('#search').click();expect(pg.locator('#answer')).to_contain_text('一致する資料が見つかりません')

parser=argparse.ArgumentParser(description='Local browser acceptance; no hardware, no policy overrides.')
parser.add_argument('projects',type=int,nargs='*',choices=[1,2,3,4,5,6,8])
a=parser.parse_args();selected=a.projects or DEFAULT
for i in selected:
 if not (ROOT/NAMES[i-1]).is_dir():parser.error(f'project folder not found: {NAMES[i-1]}')
try:
 for i in selected:start(i)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('BROWSER_EXECUTABLE') or None,headless=True,args=['--autoplay-policy=no-user-gesture-required'])
  for i in selected:run_one(i,globals()['p'+str(i)],browser);print(NAMES[i-1],results[-1]['status'])
  browser.close()
finally:
 for p in processes:p.terminate()
 for p in processes:
  try:p.wait(timeout=3)
  except: p.kill()
 for f in logs:f.close()
 for r in results:put(ROOT/r['project']/'verification/local-browser-smoke.json',json.dumps(r,ensure_ascii=False,indent=2))
 put(BASE/('verification/local-browser-smoke-summary.json'),json.dumps(results,ensure_ascii=False,indent=2))

if len(results)!=len(selected) or any(r["status"]!="PASS" for r in results):raise SystemExit(1)
