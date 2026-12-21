const vm = require("node:vm"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const root = {},
  window = {};
let stored = null;
const ctx = vm.createContext({
  assert,
  window,
  parent: window,
  location: { protocol: "file:" },
  document: { querySelector: () => root, body: {} },
  localStorage: { getItem: () => stored, setItem: (k, v) => (stored = v) },
  setInterval() {},
});
vm.runInContext(fs.readFileSync("pulse.js", "utf8"), ctx);
vm.runInContext(
  `
function click(id){root.onclick({target:{closest:()=>({id})}})}
function submit(id,...nums){root.onsubmit({preventDefault(){},target:{id,querySelectorAll:()=>nums.map(valueAsNumber=>({valueAsNumber}))}})}
assert.match(root.innerHTML,/My log/)
click('sub0');assert.equal(row()[0],0)
click('add0');click('add1');click('add2');click('add2')
submit('cost',3.22)
assert.ok(root.innerHTML.includes('A$1.61'))
submit('goals',4,3,2,40,9,17);assert.ok(root.innerHTML.includes('25%'))
click('demo');click('add0');assert.equal(row()[0],15)
click('demo');live=fresh();read();assert.equal(row()[0],1)
live.days[day(6)]=[3,2,1,200];live.days[day(7)]=[10,0,0,0]
assert.equal(totals(live,7)[0],4)
assert.ok(csv(live).includes('1,1,2,3.22'))
click('week');assert.ok(!root.innerHTML.includes('id="add0"'))
click('quiet');assert.match(root.innerHTML,/handle/)
click('rail');assert.ok(!root.innerHTML.includes('<section>'))
click('ring2');assert.match(root.innerHTML,/<section>/)
`,
  ctx,
);
console.log("Pulse logic checks passed");
vm.runInContext(
  `
click('today');click('dial');click('connect')
assert.match(root.innerHTML,/50.0%/)
assert.match(pace(live,new Date(2026,1,1,13)),/18 behind pace/)
assert.match(pace(live,new Date(2026,1,1,18)),/38 short/)
click('hitUndo');click('hitUndo');assert.equal(row()[4],1)
click('follow')
root.onsubmit({preventDefault(){},target:{id:'task',querySelectorAll:()=>[{value:'<test>'},{value:'2020-01-01T10:00'}]}})
assert.match(root.innerHTML,/&lt;test&gt;/)
assert.match(root.innerHTML,/1 due/)
click('later0');assert.match(root.innerHTML,/0 due/)
click('done0');assert.equal(live.tasks.length,0)
`,
  ctx,
);
console.log("Pacing, call and follow-up checks passed");
