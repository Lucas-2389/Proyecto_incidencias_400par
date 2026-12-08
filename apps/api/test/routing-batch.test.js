const test=require('node:test');const assert=require('node:assert/strict');
const {assessRoutingBatch}=require('../src/dispatch/routing-batch');
const {incidentScopes}=require('../src/auth/authorization');
test('routing por lotes mantiene consultas constantes al aumentar incidentes',async()=>{
 for(const size of [1,10,200]){
  let calls=0;const pool={execute:async(sql)=>{calls++;
   if(sql.includes('LEFT JOIN routing_rules'))return [Array.from({length:size},(_,i)=>({id:String(i),locationId:String(i),pointKey:'point',districtId:1,ruleId:1,institutionType:'pnp'}))];
   if(sql.includes('hasCoveredSite')){assert.match(sql,/ST_Intersects\(z.area,l.location_point\)/);assert.match(sql,/m.active=TRUE/);assert.match(sql,/u.status='active'/);return [[{pointKey:'point',institutionType:'pnp',hasCoveredSite:1,hasAuthorizedPersonnel:1,hasInactiveCandidate:0}]];}
   return [[]];}};
  const result=await assessRoutingBatch(pool,Array.from({length:size},(_,i)=>String(i)));assert.equal(calls,4);assert.equal(result.size,size);for(const value of result.values())assert.equal(value.status,'covered');
 }
});
test('routing por lotes separa cobertura compartida, inactividad y ausencia de ubicación',async()=>{
 const rows=[{id:'shared',locationId:'shared',pointKey:'a',districtId:1,ruleId:1,institutionType:'pnp'},{id:'shared',locationId:'shared',pointKey:'a',districtId:1,ruleId:2,institutionType:'samu'},{id:'inactive',locationId:'inactive',pointKey:'b',ruleId:1,institutionType:'pnp'},{id:'outside',locationId:'outside',pointKey:'c',ruleId:1,institutionType:'pnp'},{id:'missing',locationId:null}];
 const pool={execute:async(sql)=>sql.includes('LEFT JOIN routing_rules')?[rows]:sql.includes('hasCoveredSite')?[[{pointKey:'a',institutionType:'pnp',hasAuthorizedPersonnel:1,hasCoveredSite:1},{pointKey:'b',institutionType:'pnp',hasInactiveCandidate:1}]]:[[]]};
 const result=await assessRoutingBatch(pool,['shared','inactive','outside','missing']);assert.equal(result.get('shared').status,'partial');assert.equal(result.get('inactive').reason,'inactive_site');assert.equal(result.get('outside').reason,'no_coverage');assert.equal(result.get('missing').reason,'missing_location');
});
test('autorización por lote no consulta para superadmin ni concede acceso sin membresías',async()=>{
 const pool={execute:async()=>[[{id:'a',reporter_user_id:'other'}]]};assert.deepEqual([...await incidentScopes(pool,{roles:new Set(['Operador']),user:{id:'u'},memberships:[]},['a'])],[]);assert.deepEqual([...await incidentScopes({execute(){assert.fail();}},{roles:new Set(['SuperAdministrador'])},['a'])],['a']);
});
