const assert=require("node:assert/strict");
const M=require("./route.js");
const pick=(f,t,p,c)=>M.solve(M,f,t,p,c);
const sample=M.profiles.map(p=>pick("gate","studio",p.id));
assert.deepEqual(sample.map(r=>[r.distance,r.time,r.uncovered,r.stairs]),[[145,13100,145,1],[267,21360,267,0],[329,26320,0,0]]);
assert.deepEqual(sample.map(r=>r.path),[
  ["gate","lawn","studio"],["gate","garden","cross","studio"],["gate","hub","arcade","studio"]
]);
assert.equal(pick("gate","lookout","stepfree"),null);
assert.equal(pick("lookout","gate","stepfree"),null);
assert.ok(pick("gate","lookout","fastest").segments.some(e=>e.id==="tower_stair"&&e.steps));
assert.ok(pick("gate","lookout","sheltered").stairs>0,"least exposure does not imply stair avoidance");
assert.equal(pick("gate","lookout","fastest",["tower_stair"]),null);
assert.equal(pick("gate","gate","stepfree").distance,0);
assert.deepEqual(pick("gate","studio","stepfree",["north_ramp"]).path,["gate","hub","arcade","studio"]);
assert.equal(pick("gate","studio","stepfree",["north_ramp","arcade_walk"]),null);
assert.equal(pick("studio","gate","stepfree",["north_ramp","arcade_walk"]),null);
assert.equal(pick("gate","studio","fastest",["north_ramp","arcade_walk"]).stairs,1);
assert.throws(()=>pick("gate","missing","fastest"),/Unknown waypoint/);
assert.throws(()=>pick("gate","studio","unknown"),/Unknown route profile/);

const tieGraph={
  nodes:["a","b","c","z"].map(id=>({id})),
  edges:[["ab","a","b"],["bz","b","z"],["ac","a","c"],["cz","c","z"]].map(([id,a,b])=>({id,a,b,m:10,t:800,steps:false,cover:true}))
};
for(const p of M.profiles){
  const a=M.solve(tieGraph,"a","z",p.id);
  const rev={nodes:[...tieGraph.nodes].reverse(), edges:[...tieGraph.edges].reverse()};
  const b=M.solve(rev,"a","z",p.id);
  assert.deepEqual(a.path,["a","b","z"]);
  assert.deepEqual(a.path,b.path,"edge insertion order does not change the winner");
}

function independent(graph,from,to,p,closed){
  const choices=[];
  function visit(at,path,time,exposure,edgeKeys){
    if(at===to){choices.push([p==="sheltered"?exposure:time,p==="sheltered"?time:0,from+edgeKeys.join("")]);return;}
    for(const e of graph.edges){
      if(closed.includes(e.id) || (p==="stepfree"&&e.steps))continue;
      const candidate=e.a===at?e.b:e.b===at?e.a:null;
      if(!candidate||path.has(candidate))continue;
      visit(candidate,new Set([...path,candidate]),time+e.t,exposure+(e.cover?0:e.m),
        [...edgeKeys,"\0"+e.id+"\0"+candidate]);
    }
  }
  visit(from,new Set([from]),0,0,[]);
  choices.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||(a[2]<b[2]?-1:a[2]>b[2]?1:0));
  return choices[0]||null;
}
const simulated=["north_ramp","arcade_walk","front_steps"];
let checked=0;
for(let flags=0;flags<8;flags++){
  const closed=simulated.filter((_,i)=>flags&(1<<i));
  for(const {id:from} of M.nodes)for(const {id:to} of M.nodes)for(const {id:p} of M.profiles){
    const expected=independent(M,from,to,p,closed), actual=pick(from,to,p,closed);checked++;
    if(!expected){assert.equal(actual,null);continue;}
    assert.ok(actual);
    assert.deepEqual(p==="sheltered"?[actual.uncovered,actual.time,actual.key]:[actual.time,0,actual.key],expected);
    if(p==="stepfree")assert.ok(actual.segments.every(e=>!e.steps));
    assert.ok(actual.segments.every(e=>!closed.includes(e.id)));
  }
}
console.log("PASS: "+checked+" comparisons against exhaustive enumeration; ties, hard stairs constraints, reverse closures, objective differences and unreachable cases.");
