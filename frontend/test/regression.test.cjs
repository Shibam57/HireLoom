const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const root = resolve(__dirname, '..');
const read = p => readFileSync(resolve(root, p), 'utf8');
const url = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const sessionURL = url(read('src/services/session.js'));
const formatURL = url(read('src/utils/format.js'));
const values = new Map();
global.localStorage = { getItem: k => values.get(k) || null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) };
global.window = new EventTarget();
let requests = [], refreshCount = 0, refreshError = null, token = 'fresh', release;
let holdRefresh = false;
const error = (config, status, code) => Object.assign(new Error('HTTP '+status), { config, response: { status, data: { code } } });
// Axios-compatible test double: runs the actual application interceptors.
global.__fakeAxios = { create(options) {
  let request = c => c, onError = e => { throw e; };
  const client = async c => {
    c.headers ||= {}; c = request(c); requests.push({...c, headers: {...c.headers}});
    try {
      if (c.url === '/auth/refresh') {
        refreshCount++;
        if (holdRefresh) await new Promise(r => { release = r; });
        if (refreshError) throw error(c, refreshError);
        return {data: {accessToken: token}};
      }
      if (c.url === '/auth/employee/login') throw error(c, 401);
      if (c.url === '/applications/my-applications') {
        const page = c.params.page;
        return {data: {applications: page === 1 ? [{_id:'a'},{_id:'b'}] : [{_id:'b'},{_id:'c'}], pagination:{pages:2}}};
      }
      if (c.headers.Authorization === 'Bearer old') throw error(c,401,'TOKEN_EXPIRED');
      if (c.url === '/invalid') throw error(c,401);
      return {data:{ok:true}};
    } catch(e) { return onError(e); }
  };
  client.interceptors = {request: {use: f => {request=f;}}, response:{use: (_, f) => {onError=f;}}};
  for(const method of ['get','post','put','patch','delete']) client[method]=(url, data)=>client({url,method,...(method==='get'?data:{data})});
  return client;
}};
const axiosURL = url('export default globalThis.__fakeAxios;');
const apiURL = url(read('src/services/api.js').replace('"axios"',JSON.stringify(axiosURL)).replace("'./session'",JSON.stringify(sessionURL)));
let socketObject;
global.__fakeIO = (endpoint, options) => {
  const handlers = new Map();
  socketObject = {endpoint,options,connected:false,connects:0,disconnects:0,on(name,fn){handlers.set(name,fn);return this;},off(name){handlers.delete(name);},connect(){this.connects++;this.connected=true;return this;},disconnect(){this.disconnects++;this.connected=false;return this;},removeAllListeners(){handlers.clear();},fire(name,arg){handlers.get(name)?.(arg);}};
  return socketObject;
};
const socketURL = url(read('src/services/socket.js').replace("'socket.io-client'",JSON.stringify(url('export const io=globalThis.__fakeIO;'))).replace("'./api'",JSON.stringify(apiURL)).replace("'./session'",JSON.stringify(sessionURL)));
async function reset() { const session=await import(sessionURL);session.clearSession();requests=[];refreshCount=0;refreshError=null;holdRefresh=false;token='fresh';return session; }

test('currency formatting supports zero, maximum-only and stored currency',async()=>{const {formatSalary}=await import(formatURL);assert.match(formatSalary({min:0,max:100,currency:'INR'}),/₹0.*₹100/);assert.match(formatSalary({max:50,currency:'USD'}),/Up to.*50/);assert.equal(formatSalary({}), '');});
test('expired/closed jobs cannot be applied to',async()=>{const {isJobOpen}=await import(formatURL);assert.equal(isJobOpen({status:'Active',deadline:'2025-01-01'},Date.parse('2026-01-01')),false);assert.equal(isJobOpen({status:'Active'},0),true);assert.equal(isJobOpen({status:'Closed'},0),false);});
test('resume extension and 5 MB bounds',async()=>{const {resumeError}=await import(formatURL);assert.equal(resumeError({name:'cv.PDF',size:1024}), '');assert.ok(resumeError({name:'cv.exe',size:1024}));assert.ok(resumeError({name:'cv.docx',size:5242881}));assert.ok(resumeError({name:'cv.pdf',size:0}));});
test('ATS distinguishes pending, failed and real zero',async()=>{const {analysisScore}=await import(formatURL);assert.equal(analysisScore({analysisStatus:'pending',atsScore:0},'atsScore'),'Pending');assert.equal(analysisScore({analysisStatus:'failed',atsScore:0},'atsScore'),'Unavailable');assert.equal(analysisScore({analysisStatus:'completed',atsScore:0},'atsScore'),'0%');});
test('concurrent expired requests share one refresh and retry with new token',async()=>{const s=await reset();s.startSession('old');const {default:api}=await import(apiURL);await Promise.all([api.get('/one'),api.get('/two')]);assert.equal(refreshCount,1);assert.equal(s.getToken(),'fresh');assert.equal(requests.filter(r=>r.headers.Authorization==='Bearer fresh').length,2);});
test('failed login does not trigger refresh or clear current session',async()=>{const s=await reset();s.startSession('old');const {authAPI}=await import(apiURL);await assert.rejects(authAPI.loginEmployee({}));assert.equal(refreshCount,0);assert.equal(s.getToken(),'old');});
test('invalid refresh clears session and rejects waiting requests',async()=>{const s=await reset();s.startSession('old');refreshError=401;const {default:api}=await import(apiURL);const results=await Promise.allSettled([api.get('/one'),api.get('/two')]);assert.ok(results.every(r=>r.status==='rejected'));assert.equal(refreshCount,1);assert.equal(s.getToken(),null);});
test('refresh network/server error does not erase an existing token',async()=>{const s=await reset();s.startSession('old');refreshError=503;const {default:api}=await import(apiURL);await assert.rejects(api.get('/one'));assert.equal(s.getToken(),'old');});
test('late refresh cannot resurrect a cleared session',async()=>{const s=await reset();s.startSession('old');holdRefresh=true;const {refreshAccessToken}=await import(apiURL);const pending=refreshAccessToken();s.clearSession();release();await assert.rejects(pending,/Session changed/);assert.equal(s.getToken(),null);});
test('non-expired invalid token ends session without refreshing',async()=>{const s=await reset();s.startSession('valid');const {default:api}=await import(apiURL);await assert.rejects(api.get('/invalid'));assert.equal(refreshCount,0);assert.equal(s.getToken(),null);});
test('employee application collection reads all pages and de-duplicates IDs',async()=>{await reset();const {getAllMyApplications}=await import(apiURL);assert.deepEqual((await getAllMyApplications()).map(a=>a._id),['a','b','c']);assert.equal(requests.length,2);});
test('Socket.IO authenticates with latest token, reconnects on token change, and disconnects on logout',async()=>{const s=await reset();s.startSession('one');const {connectSocket,getSocket}=await import(socketURL);const connection=connectSocket();let auth;connection.options.auth(value=>auth=value);assert.deepEqual(auth,{token:'one'});s.setToken('two');connection.options.auth(value=>auth=value);assert.deepEqual(auth,{token:'two'});assert.equal(connection.connects,2);assert.equal(getSocket(),connection);s.clearSession();assert.equal(getSocket(),null);assert.equal(connection.connected,false);});
