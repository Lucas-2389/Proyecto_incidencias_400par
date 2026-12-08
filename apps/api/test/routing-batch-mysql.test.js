const test=require('node:test');const assert=require('node:assert/strict');const mysql=require('mysql2/promise');
const {loadTestDatabaseConfig}=require('../scripts/integration-config');
const {assessRoutingBatch}=require('../src/dispatch/routing-batch');
const {assessIncidentRouting}=require('../src/dispatch/suggestions');
const {incidentScopes,hasIncidentScope}=require('../src/auth/authorization');
test('MySQL: lote y evaluación individual conservan routing y autorización sobre fixtures existentes',{skip:process.env.RUN_MYSQL_INTEGRATION!=='1'},async()=>{
 const config=loadTestDatabaseConfig();assert.equal(config.database,'incidencias_test');const pool=mysql.createPool({...config,connectionLimit:4});
 try{
  const [[db]]=await pool.query('SELECT DATABASE() name');assert.equal(db.name,'incidencias_test');
  const [rows]=await pool.query('SELECT id FROM incidents ORDER BY created_at DESC,id DESC LIMIT 40');const ids=rows.map(row=>row.id);assert.ok(ids.length>1);
  const batch=await assessRoutingBatch(pool,ids);for(const id of ids)assert.deepEqual(batch.get(id),await assessIncidentRouting(pool,id));
  for(const email of ['admin-municipalidad@demo.invalid','operator-municipalidad@demo.invalid']){
   const [[user]]=await pool.execute('SELECT id FROM users WHERE email=?',[email]);assert.ok(user);
   const [roles]=await pool.execute('SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=?',[user.id]);
   const [memberships]=await pool.execute('SELECT m.institution_id,m.site_id,r.code role FROM institution_memberships m JOIN roles r ON r.id=m.role_id JOIN institutions i ON i.id=m.institution_id AND i.active=TRUE WHERE m.user_id=? AND m.active=TRUE',[user.id]);
   const auth={user,roles:new Set(roles.map(row=>row.code)),memberships};const allowed=await incidentScopes(pool,auth,ids);
   for(const id of ids)assert.equal(allowed.has(id),await hasIncidentScope(pool,auth,id));
  }
 }finally{await pool.end();}
});
