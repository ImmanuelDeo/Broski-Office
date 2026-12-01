import concurrent.futures
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import urllib.request
import urllib.error
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from core import Office, ROOT, validate_config
from server import Server

class OfficeTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
  c=json.loads((ROOT/'config/office.json').read_text());c['teams']=c['teams'][:1];c['mode']='demo';c['live_ready']=True;c['hermes_stop_args']=[];c['require_result_file']=False
  self.memory=self.root/'MEMORY.md';self.memory.write_text('Aturan brand: hijau. Bahasa Indonesia. 🧠',encoding='utf-8')
  c['memory_sources']=[{'id':'cached','path':str(self.memory)}];self.c=c;self.config=self.root/'config.json';self.save();self.o=Office(self.config,self.root/'data')
 def save(self):self.config.write_text(json.dumps(self.c))
 def tearDown(self):self.o.close();self.o.db.close();self.tmp.cleanup()
 def waitrun(self,rid,timeout=15):
  deadline=time.time()+timeout
  while time.time()<deadline:
   status=self.o.run_status(rid)
   if status in ('awaiting_approval','done','failed','cancelled','interrupted'):return status
   time.sleep(.1)
  self.fail('run timeout')
 def test_actual_utf8_bytes_and_source_readonly(self):
  before=self.memory.read_bytes();self.assertEqual(self.o.brain()['bytes'],len(before));self.o.sync_memory();self.assertEqual(before,self.memory.read_bytes())
 def test_proposals_only_after_approval(self):
  mid=self.o.propose('New rule','Make cover red');self.assertNotIn('Make cover red',self.o.snapshot()['text']);self.o.decide_memory(mid,'approved');self.assertIn('Make cover red',self.o.snapshot()['text'])
  with self.assertRaises(ValueError):self.o.decide_memory(mid,'rejected')
 def test_concurrent_proposals_no_lost_writes(self):
  with concurrent.futures.ThreadPoolExecutor(8) as p:ids=list(p.map(lambda i:self.o.propose(str(i),'content '+str(i)),range(40)))
  self.assertEqual(len(set(ids)),40);self.assertEqual(len(self.o.brain()['notes']),40)
 def test_bounded_snapshot_utf8(self):
  self.o.c['memory_context_bytes']=35;s=self.o.snapshot();self.assertLessEqual(s['included_bytes'],35);self.assertTrue(s['truncated']);s['text'].encode('utf-8')
 def test_missing_and_binary_sources(self):
  self.memory.unlink();self.o.sync_memory();self.assertEqual(self.o.brain()['sources'][0]['status'],'missing');self.memory.write_bytes(b'\xff\x00');self.o.sync_memory();self.assertEqual(self.o.brain()['sources'][0]['status'],'binary_unsupported')
 def test_configuration_guards(self):
  c=json.loads(json.dumps(self.c));c['teams'][0]['agents'][1]['profile']=c['teams'][0]['agents'][0]['profile']
  with self.assertRaises(ValueError):validate_config(c)
  with self.assertRaises(ValueError):self.o.create_run('missing','Brief',['a'])
  with self.assertRaises(ValueError):self.o.create_run('reports','Brief',[])
 def test_parallel_workers_then_reviewer_and_approval(self):
  rid=self.o.create_run('reports','Test pipeline',['A','B']);self.assertEqual(self.waitrun(rid),'awaiting_approval');tasks=self.o.rows('SELECT * FROM tasks WHERE run_id=?',(rid,));workers=[t for t in tasks if t['stage']=='worker'];review=[t for t in tasks if t['stage']=='reviewer'][0];self.assertEqual(len(workers),2);self.assertTrue(all(t['status']=='done' for t in workers));self.assertGreaterEqual(review['started'],max(t['finished'] for t in workers));self.o.approve(rid);self.assertEqual(self.o.run_status(rid),'done')
 def test_cancel_and_invalid_approval(self):
  rid=self.o.create_run('reports','Cancel test',['A','B'])
  with self.assertRaises(ValueError):self.o.approve(rid)
  self.o.cancel(rid);time.sleep(.4);self.assertEqual(self.o.run_status(rid),'cancelled');self.assertTrue(all(t['status']=='cancelled' for t in self.o.rows('SELECT * FROM tasks WHERE run_id=?',(rid,))))
 def test_restart_recovery_no_replay(self):
  self.o.close();rid=self.o.create_run('reports','Pending restart',['A']);self.o.db.close();self.o=Office(self.config,self.root/'data');self.assertEqual(self.o.run_status(rid),'interrupted')
 def test_live_subprocess_contract(self):
  stub=self.root/'hermes_stub.py';stub.write_text('import sys,pathlib\np=pathlib.Path(sys.argv[sys.argv.index("--query-file")+1]); text=p.read_text(); assert "shared_memory" in text; print("PASS: stub executed; args preserved")\n')
  self.o.c['mode']='live';self.o.c['hermes_command']=[sys.executable,str(stub)]
  rid=self.o.create_run('reports','Do not execute $(echo BAD) `oops`',['input with spaces']);self.assertEqual(self.waitrun(rid),'awaiting_approval');self.assertTrue(all('stub executed' in t['output'] for t in self.o.rows('SELECT * FROM tasks WHERE run_id=?',(rid,))))
 def test_live_nonzero_exit_is_failure(self):
  self.o.c['mode']='live';self.o.c['hermes_command']=[sys.executable,'-c','import sys;sys.exit(3)'];rid=self.o.create_run('reports','Failure',['A']);self.assertEqual(self.waitrun(rid),'failed');self.assertEqual(len(self.o.rows('SELECT * FROM tasks WHERE run_id=?',(rid,))),1)
 def test_live_timeout_is_failure(self):
  self.o.c['mode']='live';self.o.c['task_timeout_seconds']=.4;self.o.c['hermes_command']=[sys.executable,'-c','import time;time.sleep(20)'];rid=self.o.create_run('reports','Timeout',['A']);self.assertEqual(self.waitrun(rid),'failed');self.assertIn('Timeout',self.o.rows('SELECT message FROM tasks WHERE run_id=?',(rid,))[0]['message'])
 def test_live_requires_explicit_setup(self):
  self.o.c['mode']='live';self.o.c['live_ready']=False
  with self.assertRaises(ValueError): self.o.create_run('reports','Brief',['A'])
 def test_live_receipt_missing_is_not_success(self):
  self.o.c['mode']='live';self.o.c['require_result_file']=True;self.o.c['hermes_command']=[sys.executable,'-c','print("not an actual receipt")'];rid=self.o.create_run('reports','No receipt',['A']);self.assertEqual(self.waitrun(rid),'failed')
 def test_live_valid_receipt(self):
  self.o.c['mode']='live';self.o.c['require_result_file']=True
  code='import os,json,pathlib;pathlib.Path(os.environ["NEXUS_RESULT_PATH"]).write_text(json.dumps({"status":"completed","summary":"verified stub","artifacts":[]}));print("stub")'
  self.o.c['hermes_command']=[sys.executable,'-c',code];rid=self.o.create_run('reports','Receipt',['A']);self.assertEqual(self.waitrun(rid),'awaiting_approval')
  self.assertTrue(all('verified stub' in t['output'] for t in self.o.rows('SELECT * FROM tasks WHERE run_id=?',(rid,))))
 def test_reconciliation_hold_blocks_new_work(self):
  (self.o.data/'NEEDS_RECONCILIATION').write_text('Uncertain external run')
  with self.assertRaises(ValueError): self.o.create_run('reports','Brief',['A'])
 def test_progress_requires_active_task(self):
  with self.assertRaises(ValueError):self.o.progress('absent',50,'x')
  with self.assertRaises(ValueError):self.o.progress('absent',110,'x')
 def mcp(self,base,messages,url=None):
  env=os.environ.copy();env['NEXUS_DATA_DIR']=str(self.o.data);env['NEXUS_URL']=url or base;env.pop('NEXUS_TASK_ID',None)
  p=subprocess.run([sys.executable,str(ROOT/'mcp_server.py')],input='\n'.join(m if isinstance(m,str) else json.dumps(m) for m in messages)+'\n',capture_output=True,text=True,encoding='utf-8',env=env,timeout=20)
  self.assertEqual(p.returncode,0,p.stderr);return [json.loads(l) for l in p.stdout.splitlines()]
 def running_task(self,rid,timeout=10):
  deadline=time.time()+timeout
  while time.time()<deadline:
   rows=self.o.rows("SELECT id FROM tasks WHERE run_id=? AND status='running'",(rid,))
   if rows:return rows[0]['id']
   time.sleep(.05)
  self.fail('no running task')
 def test_http_auth_origin_and_static(self):
  server=Server(('127.0.0.1',0),self.o);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();base='http://127.0.0.1:'+str(server.server_port)
  try:
   with urllib.request.urlopen(base+'/') as r:self.assertIn(b'NEXUS',r.read())
   with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(base+'/api/state')
   self.assertEqual(e.exception.code,401)
   request=urllib.request.Request(base+'/api/session',headers={'Origin':'https://evil.example'})
   with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(request)
   self.assertEqual(e.exception.code,403)
   request=urllib.request.Request(base+'/api/state',headers={'Authorization':'Bearer '+server.token})
   with urllib.request.urlopen(request) as r:self.assertEqual(json.load(r)['mode'],'demo')
   with self.assertRaises(urllib.error.HTTPError):urllib.request.urlopen(base+'/%2e%2e/core.py')
  finally:server.shutdown();server.server_close();thread.join()
 def test_mcp_protocol_annotations_and_all_tools(self):
  server=Server(('127.0.0.1',0),self.o);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();base='http://127.0.0.1:'+str(server.server_port)
  try:
   out=self.mcp(base,[
    {'jsonrpc':'2.0','id':1,'method':'initialize','params':{'protocolVersion':'1999-01-01'}},
    {'jsonrpc':'2.0','method':'notifications/initialized'},
    {'jsonrpc':'2.0','id':2,'method':'ping'},
    {'jsonrpc':'2.0','id':3,'method':'tools/list'},
    {'jsonrpc':'2.0','id':4,'method':'tools/call','params':{'name':'office_brain','arguments':{'query':'brand'}}},
    {'jsonrpc':'2.0','id':5,'method':'tools/call','params':{'name':'office_propose_memory','arguments':{'title':'MCP rule','content':'Gunakan caption pendek'}}},
    {'jsonrpc':'2.0','id':6,'method':'tools/call','params':{'name':'office_brain','arguments':{'query':'caption'}}},
    {'jsonrpc':'2.0','id':7,'method':'tools/call','params':{'name':'office_propose_memory','arguments':{'title':'x'}}},
    {'jsonrpc':'2.0','id':8,'method':'tools/call','params':{'name':'office_progress','arguments':{'progress':101,'message':'x'}}},
    {'jsonrpc':'2.0','id':9,'method':'tools/call','params':{'name':'office_progress','arguments':{'task_id':'absent','progress':10,'message':'x'}}},
    {'jsonrpc':'2.0','id':10,'method':'tools/call','params':{'name':'office_unknown','arguments':{}}},
    'not json'])
   self.assertEqual(len(out),11)
   self.assertEqual([r for r in out if r.get('id') is None][0]['error']['code'],-32700)
   by={r['id']:r for r in out if r.get('id') is not None}
   self.assertEqual(by[1]['result']['protocolVersion'],'2024-11-05');self.assertEqual(by[2]['result'],{})
   tools={t['name']:t for t in by[3]['result']['tools']}
   self.assertEqual(set(tools),{'office_brain','office_propose_memory','office_progress'})
   expected={'office_brain':(True,False,True,False),'office_propose_memory':(False,False,False,False),'office_progress':(False,False,True,False)}
   for name,hints in expected.items():
    a=tools[name]['annotations']
    self.assertEqual((a['readOnlyHint'],a['destructiveHint'],a['idempotentHint'],a['openWorldHint']),hints)
    for v in a.values():self.assertIsInstance(v,bool)
   brain=json.loads(by[4]['result']['content'][0]['text']);self.assertFalse(by[4]['result']['isError']);self.assertIn('Aturan brand',json.dumps(brain));self.assertIn('\U0001f9e0',by[4]['result']['content'][0]['text'])
   self.assertTrue(all(n['status']=='approved' for n in brain['notes']));self.assertTrue(all(s['status']=='ready' for s in brain['sources']))
   mid=json.loads(by[5]['result']['content'][0]['text'])['id'];self.assertNotIn('Gunakan caption pendek',by[6]['result']['content'][0]['text'])
   self.assertIn('title dan content wajib string',by[7]['result']['content'][0]['text'])
   self.assertIn('progress: integer 0..100',by[8]['result']['content'][0]['text'])
   self.assertIn('Task tidak aktif',by[9]['result']['content'][0]['text'])
   self.assertIn('Unknown tool',by[10]['result']['content'][0]['text'])
   self.o.decide_memory(mid,'approved');rid=self.o.create_run('reports','MCP progress',['A']);tid=self.running_task(rid)
   out=self.mcp(base,[
    {'jsonrpc':'2.0','id':1,'method':'tools/call','params':{'name':'office_brain','arguments':{'query':'caption'}}},
    {'jsonrpc':'2.0','id':2,'method':'tools/call','params':{'name':'office_progress','arguments':{'task_id':tid,'progress':60,'message':'MCP milestone'}}}])
   self.assertIn('Gunakan caption pendek',out[0]['result']['content'][0]['text'])
   self.assertFalse(out[1]['result']['isError']);self.assertGreaterEqual(self.o.rows('SELECT progress FROM tasks WHERE id=?',(tid,))[0]['progress'],60)
   out=self.mcp(base,[{'jsonrpc':'2.0','id':1,'method':'tools/call','params':{'name':'office_brain','arguments':{}}}],url='https://evil.example')
   self.assertIn('NEXUS_URL must be loopback HTTP',out[0]['result']['content'][0]['text'])
  finally:server.shutdown();server.server_close();thread.join()
if __name__=='__main__':unittest.main()
