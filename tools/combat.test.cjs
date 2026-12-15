const test=require('node:test');
const assert=require('node:assert/strict');
const {create,preview,advance,intent}=require('../src/combat');
test('break cancels two actions, boosts one follow-up, then restores shield',()=>{
  const before=create(false);
  const hit=advance(before,1,1);
  assert.equal(hit.taken,0);assert.equal(hit.brokenNow,true);
  assert.equal(intent(hit.state)[1],0);
  assert.deepEqual(before,create(false));
  const follow=advance(hit.state,2,1);
  assert.equal(follow.damage,230);assert.equal(follow.taken,0);
  assert.equal(follow.state.shield,3);assert.equal(follow.state.broken,false);
  assert.equal(advance(follow.state,0,0).state.over,'win');
});
test('invalid resources or boost do not consume a turn',()=>{
  const before={...create(true),kits:0,ep:1};
  for(const [i,k] of [[4,0],[3,1],[1,0],[2,0],[0,2],[0,-1],[0,.2],[9,0]]){
    assert.ok(preview(before,i,k).error);
    assert.equal(advance(before,i,k),null);
  }
});
test('guard gives resources, heals are limited, story mode is more forgiving',()=>{
  const normal=create(true),easy=create(true,true,true);
  assert.ok(easy.maxHp>normal.maxHp&&intent(easy)[1]<intent(normal)[1]);
  const guard=advance(normal,3);
  assert.equal(guard.taken,6);assert.equal(guard.state.bp,3);
  const heal=advance(guard.state,4);
  assert.equal(heal.hitState.hp,190);assert.equal(heal.hitState.kits,1);
  assert.equal(easy.kits,3);
});
test('boss can be defeated at normal difficulty without any side quests',()=>{
  let s=create(true),shifts=0;
  for(const [i,k] of [[0,1],[0,1],[0,0],[2,2],[3,0],[1,0],[4,0],[1,2],[1,0],[2,3]]){
    const step=advance(s,i,k);
    s=step.state;
    if(step.shift){shifts++;assert.deepEqual(s.weak,[0,1]);}
  }
  assert.equal(shifts,1);assert.equal(s.over,'win');assert.equal(s.hp,81);
  assert.equal(advance(s,0),null);
});
test('loss is terminal, phase change still respects a simultaneous break',()=>{
  const s=create(true),r=advance({...s,hp:1},0);
  assert.equal(r.state.over,'loss');assert.equal(advance(r.state,4),null);
  const result=advance({...s,enemy:501,shield:1},0);
  assert.equal(result.shift,true);
  assert.equal(result.state.broken,true);
  assert.equal(advance(result.state,2).state.shield,6);
});
test('deterministic simulation preserves resource bounds and terminates',()=>{
  let seed=432168;
  const random=n=>((seed=(seed*16807)%2147483647)%n);
  for(let j=0;j<600;j++){
    let s=create(j%2===0,j%3===0,j%4<2);
    for(let i=0;i<300&&!s.over;i++){
      const action=random(5),boost=action<3?random(s.bp+1):0;
      const a=advance(s,action,boost)||advance(s,0,0);s=a.state;
      for(const [val,upper] of [[s.hp,s.maxHp],[s.ep,s.maxEp],[s.bp,3],[s.kits,3],[s.shield,s.maxShield],[s.enemy,s.maxEnemy]]){
        assert.ok(Number.isInteger(val)&&val>=0&&val<=upper);
      }
    }
    assert.ok(s.over);
  }
});
