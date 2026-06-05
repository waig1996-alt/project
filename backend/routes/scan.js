const router = require('express').Router();
const http = require('http');
const fs = require('fs');

function getToken() {
  try { return fs.readFileSync('/var/opt/gitlab/tokens/admin_token.txt', 'utf8').trim(); }
  catch(e) { return null; }
}

const GITLAB_HOST = 'gitlab'; const GITLAB_PORT = 8929;
const DEFECTDOJO_HOST = 'defectdojo'; const DEFECTDOJO_PORT = 8081;
const DEFECTDOJO_TOKEN = '0000000000000000000000000000000000000000';
let projectId = null;
let ciContent = `
stages: [sast, sca, secrets, dast]
semgrep:
  stage: sast
  image: semgrep/semgrep:1.59.0
  script: ["semgrep", "ci", "--config=p/owasp-top-ten", "--json", "-o", "semgrep.json", "||", "true"]
  artifacts: {paths: [semgrep.json]}
trivy:
  stage: sca
  image: aquasec/trivy:0.48.0
  script: ["trivy", "fs", "--format", "json", "-o", "trivy.json", "/builds", "||", "true"]
  artifacts: {paths: [trivy.json]}
gitleaks:
  stage: secrets
  image: zricethezav/gitleaks:v8.18.0
  script: ["gitleaks", "detect", "--source", "/builds", "--format", "json", "-o", "gitleaks.json", "||", "true"]
  artifacts: {paths: [gitleaks.json]}
zap:
  stage: dast
  image: owasp/zap2docker-stable:2.14.0
  script: ["zap-baseline.py", "-t", "http://taskflow-app:3000", "-r", "zap_report.html", "||", "true"]
  artifacts: {paths: [zap_report.html]}
`;

function gitlabReq(path, method, body) { return new Promise((resolve, reject) => { const token = getToken(); if (!token) { reject(new Error('Token not available yet')); return; } const postData = body ? JSON.stringify(body) : null; const opts = { hostname: GITLAB_HOST, port: GITLAB_PORT, path: path, method: method || 'GET', headers: { 'PRIVATE-TOKEN': token, 'Content-Type': 'application/json' } }; if (postData) opts.headers['Content-Length'] = Buffer.byteLength(postData); const req2 = http.request(opts, res2 => { let data = ''; res2.on('data', c => data += c); res2.on('end', () => resolve({ status: res2.statusCode, data: tryParse(data) })); }); req2.on('error', e => reject(e)); if (postData) req2.write(postData); req2.end(); }); }
function dojoReq(path) { return new Promise((resolve, reject) => { http.get({ hostname: DEFECTDOJO_HOST, port: DEFECTDOJO_PORT, path: path, headers: { 'Authorization': 'Token ' + DEFECTDOJO_TOKEN } }, res2 => { let data = ''; res2.on('data', c => data += c); res2.on('end', () => resolve(tryParse(data))); }).on('error', e => reject(e)); }); }
function tryParse(s) { try { return JSON.parse(s); } catch(e) { return s; } }

router.get('/status', async (req, res) => {
  if (req.query.pipeline) {
    try {
      const [pr, jr] = await Promise.all([
        gitlabReq('/api/v4/projects/' + projectId + '/pipelines/' + req.query.pipeline),
        gitlabReq('/api/v4/projects/' + projectId + '/pipelines/' + req.query.pipeline + '/jobs')
      ]);
      const p = pr.data; const jobs = jr.data || [];
      const stages = {}; jobs.forEach(j => { stages[j.stage] = stages[j.stage] || []; stages[j.stage].push({ name: j.name, status: j.status }); });
      const stageNames = Object.keys(stages);
      const finished = ['success','failed','canceled','skipped'].includes(p.status);
      res.json({ ok: true, status: p.status, stages: stages, stage_names: stageNames, finished: finished });
    } catch(e) { res.json({ ok: false, error: e.message }); }
    return;
  }
  if (projectId) { try { const r = await gitlabReq('/api/v4/projects/' + projectId); if (r.status === 200) return res.json({ initialized: true }); } catch(e) {} }
  res.json({ initialized: false });
});

router.post('/init', async (req, res) => {
  try {
    let r = await gitlabReq('/api/v4/projects', 'POST', { name: 'taskflow-security', visibility: 'public', initialize_with_readme: false });
    if (r.status === 400 && r.data && r.data.message && r.data.message.name && r.data.message.name.includes('already')) {
      const list = await gitlabReq('/api/v4/projects?search=taskflow-security');
      if (list.data && list.data.length>0) { projectId=list.data[0].id; return res.json({ ok:true, message:'Project exists (ID:'+projectId+')' }); }
    }
    if (r.status !== 200 && r.status !== 201) return res.json({ ok:false, error:'Cannot create: '+JSON.stringify(r.data) });
    projectId = r.data.id;
    await gitlabReq('/api/v4/projects/'+projectId+'/repository/files/.gitlab-ci.yml','POST',{branch:'main',content:ciContent,commit_message:'Add CI config'});
    res.json({ ok:true, message:'Project created (ID:'+projectId+')' });
  } catch(e) { res.json({ ok:false, error:e.message }); }
});

router.post('/trigger', async (req, res) => {
  if (!projectId) { try { const list = await gitlabReq('/api/v4/projects?search=taskflow-security'); if (list.data&&list.data.length>0) projectId=list.data[0].id; } catch(e) {} }
  if (!projectId) return res.json({ ok:false, error:'Сначала инициализируйте проект' });
  try {
    let content = ciContent + '\n# '+new Date().toISOString()+'\n';
    const gf = await gitlabReq('/api/v4/projects/'+projectId+'/repository/files/.gitlab-ci.yml?ref=main');
    if (gf.status===200) await gitlabReq('/api/v4/projects/'+projectId+'/repository/files/.gitlab-ci.yml','PUT',{branch:'main',content:content,commit_message:'Trigger scan',encoding:'text'});
    else await gitlabReq('/api/v4/projects/'+projectId+'/repository/files/.gitlab-ci.yml','POST',{branch:'main',content:content,commit_message:'Create CI'});
    const r = await gitlabReq('/api/v4/projects/'+projectId+'/pipeline','POST',{ref:'main'});
    if (r.data&&r.data.id) { res.json({ ok:true, pipeline_id:r.data.id, pipeline_url:'http://localhost:8929/root/taskflow-security/-/pipelines/'+r.data.id }); }
    else res.json({ ok:false, error:'Cannot trigger: '+JSON.stringify(r.data) });
  } catch(e) { res.json({ ok:false, error:e.message }); }
});

router.get('/findings', async (req, res) => {
  try {
    const data = await dojoReq('/api/v2/findings/?limit=100');
    const findings = (data.results||[]).map(f=>({title:f.title,severity:f.severity,cvss:f.cvssv3_score,cwe:'CWE-'+(f.cwe||'*'),tool:f.scanner_confidence_text||f.test_title||'*'}));
    const counts={Critical:0,High:0,Medium:0,Low:0,Info:0}; findings.forEach(f=>{const s=f.severity||'Info';counts[s]=(counts[s]||0)+1;});
    res.json({total:findings.length,critical:counts.Critical||0,high:counts.High||0,medium:counts.Medium||0,low:counts.Low||0,findings});
  } catch(e) { res.json({total:0,critical:0,high:0,medium:0,low:0,findings:[]}); }
});

module.exports = router;