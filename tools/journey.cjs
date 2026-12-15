// Black-box browser playthrough. Never sets save data or manipulates game objects.
const {chromium}=require('playwright'),fs=require('node:fs');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const output=resolve('output/playwright');
fs.mkdirSync(output,{recursive:true});
(async()=>{
  const url=process.argv[2]||pathToFileURL(resolve('index.html')).href;
  const exe=process.env.BROWSER_PATH;
  const browser=await chromium.launch({headless:true,...(exe?{executablePath:exe}:fs.existsSync(chromium.executablePath())?{}:{channel:'chrome'})});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const faults=[];
  page.on('pageerror',e=>{console.error(e.message);faults.push(e.message);});
  page.on('console',msg=>{if(msg.type()==='error')faults.push(msg.text());});
  page.on('response',r=>{if(r.status()>=400)faults.push(r.url());});
  page.setDefaultTimeout(12000);
  const find=selector=>page.locator(selector);
  const action=id=>find('[data-action="'+id+'"]');
  const click=async id=>action(id).click();
  const key=async name=>page.keyboard.press(name);
  const wait=async selector=>find(selector).first().waitFor();
  const panel=async title=>page.getByRole('heading',{name:title,exact:true}).waitFor();
  const shot=async (name,delay=0)=>{
    if(delay)await page.waitForTimeout(delay);
    await page.screenshot({path:resolve(output,name+'.png')});
    if(['title','quay','boss'].includes(name))await page.screenshot({path:resolve(output,name+'.jpg'),quality:92});
    console.log('screen',name);
  };
  async function dialogue(n){
    await wait('.dialogue');
    for(let i=0;i<n;i++){
      assert.ok(await find('.line').isVisible(),'missing line '+(i+1));
      await key('Enter');
    }
  }
  async function skip(){
    await click('skip');await panel('跳过这段对白？');await click('pick-0');
  }
  async function turn(i,k=0){
    await wait('.combat:not(.busy) .actions');
    for(let j=0;j<k;j++)await click('plus');
    assert.equal(await find('.power .lit').count(),k);
    await click('use-'+i);
    await wait('.busy, .dialogue, .panel');
    await find('.busy').waitFor({state:'detached'});
  }
  async function alternate(){
    await click('settings');await click('pick-4');await key('Escape');
    await click('new');await skip();
    await click('walk-lift');await wait('#notice.show');
    assert.match(await find('#notice').innerText(),/已锁/);
    await click('walk-captain');await skip();
    await click('walk-lift');await skip();
    await click('walk-back');await wait('#mark-lift');
    await click('walk-lift');await wait('#mark-tech');
    await click('walk-tech');await skip();await panel('白鲸 · 声纹锁');
    for(const k of ['3','1','2','4','3'])await key(k);
    await skip();await panel('战斗指引');await key('Enter');
    await turn(1,1);await turn(2,1);await turn(1,1);
    await panel('战斗胜利');await key('Enter');await skip();
    await click('walk-gate');await panel('驶向外海');await key('Enter');await skip();
    await turn(1);await turn(1);await turn(1);await turn(1);await turn(0);
    await panel('白鲸沉默了');await shot('defeat');
    await click('pick-1');await wait('.actions');
    assert.match(await find('.pilot').textContent(),/剧情模式/);
    await turn(0,1);await turn(0,1);await turn(0);await turn(2,2);
    await turn(3);await turn(1);await skip();
    await turn(4);await turn(1,2);await turn(1);await turn(2,3);
    await panel('战斗胜利');await key('Enter');await skip();
    await panel('最后一声钟');
    assert.equal(await action('pick-2').isDisabled(),true);
    await click('pick-0');await skip();await panel('沿岸灯火');
    assert.deepEqual(faults,[]);
    console.log('PASS: locked elevator, return trip, loss, story mode retry, no-tape ending lock.');
  }
  try{
    await page.goto(url);await wait('.titlemenu');await shot('title',1550);
    assert.equal(await action('resume').isDisabled(),true);
    if(process.argv.includes('--alternate'))return await alternate();
    await click('guide');await panel('旅人手册');await key('Escape');
    await click('settings');await panel('游戏设置');await click('pick-2');
    assert.match(await action('pick-2').textContent(),/即时/);
    await key('Escape');
    await key('Enter');await wait('.dialogue');await key('l');await panel('对白记录');await key('Escape');
    await dialogue(5);await shot('prologue',720);await dialogue(1);
    await wait('#mark-ticket');await shot('quay');
    await page.keyboard.down('d');await page.waitForTimeout(350);await shot('walk');
    await page.keyboard.up('d');
    await click('walk-ticket');await dialogue(4);await wait('#mark-captain');
    assert.match(await find('.tapes').textContent(),/1 \/ 2/);
    await click('walk-captain');await wait('.dialogue');await shot('captain',370);await dialogue(8);
    await wait('#mark-lift');await key('Escape');await panel('暂停');await click('pick-1');await panel('航行日志');
    await key('Escape');await key('Escape');
    await page.reload();await wait('.titlemenu');await key('Enter');await wait('#mark-lift');
    assert.match(await find('.area').textContent(),/升降梯/);
    await click('walk-lift');await wait('.dialogue');await shot('arrival',800);await dialogue(4);
    await wait('#mark-log');await shot('dock');
    await click('walk-log');await dialogue(4);
    await click('walk-supply');await dialogue(3);await click('walk-tech');await dialogue(3);
    await panel('白鲸 · 声纹锁');await key('1');
    assert.match(await find('.tuning').textContent(),/音序不对/);
    await shot('tuning',400);
    for(const k of ['3','1','2','4','3'])await key(k);
    await dialogue(3);await panel('战斗指引');await key('Enter');
    await shot('battle',800);await turn(1,1);
    assert.match(await find('.traits').textContent(),/击破/);
    await turn(2,1);await turn(1,1);await panel('战斗胜利');
    await key('Enter');await dialogue(4);
    await wait('#mark-gate');assert.match(await find('.tapes').textContent(),/2 \/ 2/);
    await click('walk-gate');await panel('驶向外海');await key('Enter');await skip();
    await wait('.actions');await shot('boss',1000);
    await key('h');await panel('战斗指引');await key('Escape');
    await turn(0,1);await turn(0,1);await turn(0);await turn(2,2);
    await shot('heavy');await turn(3);await turn(1);await dialogue(3);
    await turn(4);await turn(1,2);await turn(1);await shot('break');await turn(2,3);
    await panel('战斗胜利');await key('Enter');await dialogue(4);await panel('最后一声钟');
    await shot('choose',350);
    for(const [i,title,lines] of [[2,'候鸟归途',5],[1,'潮间之屋',3],[0,'沿岸灯火',4]]){
      await click('pick-'+i);await dialogue(lines);await panel(title);
      if(i===2)await shot('ending',900);
      if(i>0){await click('replay');await skip();await panel('最后一声钟');}
    }
    assert.match(await find('.chapter').textContent(),/3 \/ 3/);
    await click('home');await click('new');await panel('开始新旅程');await key('Escape');
    await click('resume');await skip();await panel('最后一声钟');
    assert.equal(await action('pick-2').isEnabled(),true);
    await page.setViewportSize({width:1024,height:768});await shot('windowed',700);
    assert.deepEqual(faults,[]);
    console.log('PASS: two areas, dialogue log, collection, save/load, wrong and correct code, combat, 3 endings, replay. No runtime errors.');
  }catch(e){
    await shot('failure');
    console.error(await find('body').innerText(),faults);
    throw e;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
