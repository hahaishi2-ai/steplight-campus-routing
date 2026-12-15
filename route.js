(function(root){
  "use strict";
  const nodes=[
    {id:"gate", name:"West Gate",x:75,y:224},
    {id:"garden",name:"Rain Garden",x:223,y:90},
    {id:"cross",name:"North Walk",x:440,y:90},
    {id:"lawn",name:"Sun Steps",x:318,y:220},
    {id:"hub",name:"Student Hub",x:196,y:355},
    {id:"arcade",name:"Covered Arcade",x:419,y:355},
    {id:"studio",name:"Design Studio",x:582,y:227},
    {id:"lookout",name:"Lookout",x:601,y:64}
  ];
  // Times are integer model ticks (one tick = 1/100 second), not measured travel times.
  const edge=(id,a,b,m,steps,cover,label)=>({id,a,b,m,steps,cover,label,t:m*(steps?100:80)});
  const edges=[
    edge("front_steps","gate","lawn",75,true,false,"Front steps"),
    edge("central_lane","lawn","studio",70,false,false,"Central lane"),
    edge("north_entry","gate","garden",100,false,false,"Garden path"),
    edge("north_ramp","garden","cross",82,false,false,"North Ramp"),
    edge("north_turn","cross","studio",85,false,false,"Studio walk"),
    edge("hub_awning","gate","hub",100,false,true,"Hub awning"),
    edge("arcade_walk","hub","arcade",125,false,true,"Arcade Walk"),
    edge("studio_canopy","arcade","studio",104,false,true,"Studio canopy"),
    edge("tower_stair","cross","lookout",56,true,false,"Lookout stair"),
    edge("garden_link","garden","hub",146,false,false,"Garden connector")
  ];
  const profiles=[
    {id:"fastest",label:"Quickest",rule:"Minimizes estimated travel time."},
    {id:"stepfree",label:"Step-free",rule:"Excludes every edge marked stairs, then minimizes time."},
    {id:"sheltered",label:"Most sheltered",rule:"Minimizes uncovered meters, then travel time."}
  ];
  const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1]||(a[2]<b[2]?-1:a[2]>b[2]?1:0);
  function solve(graph,from,to,profile,closed=[]){
    if(!profiles.some(p=>p.id===profile)) throw Error("Unknown route profile.");
    const known=new Set(graph.nodes.map(n=>n.id));
    if(!known.has(from)||!known.has(to)) throw Error("Unknown waypoint.");
    const blocked=new Set(closed), adjacency=new Map(Array.from(known,id=>[id,[]]));
    graph.edges.forEach(e=>{
      if(blocked.has(e.id)||(profile==="stepfree"&&e.steps)) return;
      adjacency.get(e.a).push({edge:e,to:e.b}); adjacency.get(e.b).push({edge:e,to:e.a});
    });
    const key=r=>profile==="sheltered"?[r.uncovered,r.time,r.key]:[r.time,0,r.key];
    const first={at:from,key:from,path:[from],segments:[],distance:0,time:0,uncovered:0,stairs:0};
    const pool=[first], best=new Map([[from,first]]);
    while(pool.length){
      pool.sort((a,b)=>cmp(key(a),key(b)));
      const cur=pool.shift();
      if(best.get(cur.at)!==cur)continue;
      if(cur.at===to)return cur;
      for(const next of adjacency.get(cur.at)){
        const e=next.edge;
        const candidate={at:next.to,key:cur.key+"\0"+e.id+"\0"+next.to,
          path:cur.path.concat(next.to),segments:cur.segments.concat(e),
          distance:cur.distance+e.m,time:cur.time+e.t,uncovered:cur.uncovered+(e.cover?0:e.m),
          stairs:cur.stairs+(e.steps?1:0)};
        if(!best.has(next.to)||cmp(key(candidate),key(best.get(next.to)))<0){
          best.set(next.to,candidate);pool.push(candidate);
        }
      }
    }
    return null;
  }
  const api={nodes,edges,profiles,solve,comp:(a,b)=>cmp(a,b)};
  if(typeof module==="object"&&module.exports)module.exports=api;else root.StepModel=api;
})(typeof globalThis==="object"?globalThis:this);
