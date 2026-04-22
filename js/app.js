/* ===== STATE ===== */
let currentUser = 'admin';
let currentMod = 'rpt';
let navCollapsed = false;
let configuredAPIs = [];

const USER_MODULES = {
  admin: ['rpt','sec','eff','cog','tech','fw','stk','api'],
  user:  ['rpt','sec','eff','stk']
};
const MOD_COLORS = {
  rpt:  {cm:'var(--rpt)',  cmd:'var(--rpt-d)', cmb:'rgba(74,158,255,.2)'},
  sec:  {cm:'var(--sec)',  cmd:'var(--sec-d)', cmb:'rgba(61,214,140,.2)'},
  eff:  {cm:'var(--eff)',  cmd:'var(--eff-d)', cmb:'rgba(255,140,66,.2)'},
  cog:  {cm:'var(--cog)',  cmd:'var(--cog-d)', cmb:'rgba(179,136,255,.2)'},
  tech: {cm:'var(--tec)',  cmd:'var(--tec-d)', cmb:'rgba(38,198,218,.2)'},
  fw:   {cm:'var(--fw)',   cmd:'var(--fw-d)',  cmb:'rgba(255,215,64,.2)'},
  stk:  {cm:'#ff6b9d', cmd:'rgba(255,107,157,.1)', cmb:'rgba(255,107,157,.2)'},
  api:  {cm:'var(--api)',  cmd:'var(--api-d)', cmb:'rgba(255,107,157,.2)'},
};

/* ===== SEND PROMPT ===== */
function sp(t){if(window.sendPrompt)window.sendPrompt(t);}

/* ===== NAV COLLAPSE ===== */
function toggleNav(){
  navCollapsed = !navCollapsed;
  document.getElementById('app').classList.toggle('nav-collapsed', navCollapsed);
}

/* ===== APPLY MODULE THEME ===== */
function applyTheme(mod){
  const c = MOD_COLORS[mod] || MOD_COLORS.rpt;
  const content = document.querySelector('.content');
  const nav2 = document.getElementById('nav2');
  [content, nav2].forEach(el=>{
    el.style.setProperty('--cm', c.cm);
    el.style.setProperty('--cmd', c.cmd);
    el.style.setProperty('--cmb', c.cmb);
  });
  // update n2i active colors
  document.querySelectorAll('.n2i.on').forEach(n=>{
    n.style.color = c.cm;
    n.style.borderLeftColor = c.cm;
  });
}

/* ===== SWITCH MODULE ===== */
function switchMod(btn, mod){
  if(!USER_MODULES[currentUser].includes(mod)){
    const tip = mod === 'api' ? '管理员功能' : '该模块仅管理员可用';
    if(!USER_MODULES['admin'].includes(mod)) return;
    alert('🔒 ' + tip + ' — 请切换为管理员账号');
    return;
  }
  currentMod = mod;
  document.querySelectorAll('.n1').forEach(b=>b.classList.remove('on'));
  if(btn) btn.classList.add('on');
  document.querySelectorAll('.n2g').forEach(g=>g.style.display='none');
  const g = document.getElementById('n2g-'+mod);
  if(g){g.style.display='block';const f=g.querySelector('.n2i');if(f)f.click();}
  applyTheme(mod);
}

/* ===== GO TO PANEL ===== */
function go(btn, id){
  const g = btn.closest('.n2g');
  if(g) g.querySelectorAll('.n2i').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('on'));
  const p = document.getElementById('p-'+id);
  if(p) p.classList.add('on');
}

/* ===== REPORT VIEWER ===== */
function viewReport(item, type, date, title, body){
  item.closest('.inbox').querySelectorAll('.inbox-item').forEach(i=>i.classList.remove('active'));
  item.classList.add('active');
  const c = MOD_COLORS[currentMod];
  item.style.setProperty('--cmd', c.cmd);
  item.style.setProperty('--cmb', c.cmb);
  const t=document.getElementById('rv-'+type+'-title'), d=document.getElementById('rv-'+type+'-date'), b=document.getElementById('rv-'+type+'-body');
  if(t)t.textContent=title; if(d)d.textContent=date; if(b)b.innerHTML=body;
}

/* ===== AI CALL ===== */
function doAI(panelId, prompt){
  const ra = document.getElementById('r-'+panelId);
  if(!ra) return;
  if(configuredAPIs.length === 0){
    ra.innerHTML = '<div style="color:var(--dn);font-size:13px;font-family:var(--mono)">⚠ 尚未配置模型API，请前往 <b>API配置</b> 模块添加</div>';
    return;
  }
  ra.classList.add('loading');
  ra.classList.remove('has-result');
  ra.innerHTML = '';
  sp(prompt);
  setTimeout(()=>{
    ra.classList.remove('loading');
    ra.classList.add('has-result');
    ra.innerHTML = `<div style="color:var(--t2);font-size:14px;line-height:1.8">
      <b style="color:var(--t1)">AI 分析结果</b><br><br>
      [此处展示AI生成结果。在实际集成后，将通过配置的 <code style="background:var(--bg3);padding:1px 5px;border-radius:3px;font-size:12px">${configuredAPIs[0]?.name||'模型'}</code> 接口实时返回内容。]<br><br>
      提示词已发送：<code style="background:var(--bg3);padding:2px 7px;border-radius:4px;font-size:11px;color:var(--amber)">${prompt.slice(0,60)}...</code>
    </div>`;
  }, 1200);
}

/* ===== EARNINGS ===== */
function doEarnings(){
  const co = document.getElementById('earn-co').value||'该公司';
  const tab = document.getElementById('earn-tab-text').classList.contains('on');
  let data = '';
  if(tab){
    data = document.getElementById('earn-data').value;
  } else {
    const url = document.getElementById('earn-url').value;
    const files = document.getElementById('file-list-earnings').children.length;
    data = url ? '[链接：'+url+']' : (files>0 ? '[已上传附件，请识别内容]' : '[请提供数据]');
  }
  const type = document.querySelector('#p-eff-earnings .pill.on')?.textContent||'业绩';
  const prompt = document.getElementById('pt-earnings').innerText.replace('{公司名称}',co).replace('{报告类型}',type).replace('{财务数据}',data||'[请补充数据]');
  doAI('eff-earnings', prompt);
}
function switchEarnTab(tab){
  const isText = tab==='text';
  document.getElementById('earn-tab-text').classList.toggle('on',isText);
  document.getElementById('earn-tab-file').classList.toggle('on',!isText);
  document.getElementById('earn-tab-text').style.background = isText?'var(--bg2)':'transparent';
  document.getElementById('earn-tab-text').style.color = isText?'var(--t1)':'var(--t3)';
  document.getElementById('earn-tab-file').style.background = !isText?'var(--bg2)':'transparent';
  document.getElementById('earn-tab-file').style.color = !isText?'var(--t1)':'var(--t3)';
  document.getElementById('earn-input-text').style.display = isText?'block':'none';
  document.getElementById('earn-input-file').style.display = isText?'none':'block';
}
function handleEarningsFiles(files){
  const list = document.getElementById('file-list-earnings');
  list.innerHTML = '';
  Array.from(files).forEach(f=>{
    const ext=f.name.split('.').pop().toLowerCase();
    const ico=['png','jpg','jpeg','webp'].includes(ext)?'🖼️':ext==='pdf'?'📄':'📊';
    const item=document.createElement('div');item.className='fi';
    item.innerHTML='<span class="fi-ico">'+ico+'</span><span class="fi-nm">'+f.name+'</span><span class="bdg bdg-g">已加载</span>';
    list.appendChild(item);
  });
}
['dragover','dragleave','drop'].forEach(ev=>{
  const dz=document.getElementById('earn-drop-zone');
  if(dz)dz.addEventListener(ev,e=>{e.preventDefault();if(ev==='drop')handleEarningsFiles(e.dataTransfer.files);});
});

/* ===== OUTLINE ===== */
function doOutline(){
  const co = document.getElementById('outline-co').value||'该公司';
  const type = document.querySelector('#p-eff-outline .pill.on')?.textContent||'跟踪调研';
  const prompt = document.getElementById('pt-outline').innerText.replace('{公司名称}',co).replace('{调研类型}',type);
  doAI('eff-outline', prompt);
}

/* ===== EXPIRED ===== */
let expiredFileName = '';
function handleExpired(files){
  if(!files[0]) return;
  const f = files[0];
  expiredFileName = f.name;
  document.getElementById('drop-zone-expired').style.display = 'none';
  document.getElementById('expired-file-status').style.display = 'block';
  document.getElementById('expired-file-name').textContent = f.name;
  document.getElementById('expired-file-info').textContent = '大小：' + (f.size/1024).toFixed(1) + ' KB · 等待生成';
}
function clearExpiredFile(){
  expiredFileName = '';
  document.getElementById('fup-expired').value = '';
  document.getElementById('drop-zone-expired').style.display = '';
  document.getElementById('expired-file-status').style.display = 'none';
  document.getElementById('expired-preview-section').style.display = 'none';
  document.getElementById('expired-placeholder').style.display = '';
}
function clearExpiredPreview(){
  document.getElementById('expired-preview-section').style.display = 'none';
  document.getElementById('expired-placeholder').style.display = '';
}
function doExpired(){
  if(!expiredFileName){
    document.getElementById('expired-placeholder').innerHTML='<div style="color:var(--dn);font-size:13px;font-family:var(--mono)">⚠ 请先上传 Excel 持仓文件</div>';
    return;
  }
  if(configuredAPIs.length===0){
    document.getElementById('expired-placeholder').innerHTML='<div style="color:var(--dn);font-size:13px;font-family:var(--mono)">⚠ 尚未配置模型API，请前往 API配置 模块添加</div>';
    return;
  }
  document.getElementById('expired-placeholder').style.display='none';
  document.getElementById('expired-preview-section').style.display='block';
  const ra = document.getElementById('r-eff-expired');
  ra.classList.add('loading'); ra.innerHTML='';
  const prompt = document.getElementById('pt-expired').innerText;
  sp(prompt + ' [文件：' + expiredFileName + ']');
  setTimeout(()=>{
    ra.classList.remove('loading');
    ra.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:13px">
      <tr style="background:rgba(255,255,255,.04)">
        <th style="padding:8px 10px;text-align:left;border-bottom:1px solid var(--b0);color:var(--t3);font-size:11px;font-weight:700">股票代码</th>
        <th style="padding:8px 10px;text-align:left;border-bottom:1px solid var(--b0);color:var(--t3);font-size:11px;font-weight:700">公司名称</th>
        <th style="padding:8px 10px;text-align:left;border-bottom:1px solid var(--b0);color:var(--t3);font-size:11px;font-weight:700">原始逻辑概述</th>
        <th style="padding:8px 10px;text-align:left;border-bottom:1px solid var(--b0);color:var(--t3);font-size:11px;font-weight:700">逻辑状态</th>
        <th style="padding:8px 10px;text-align:left;border-bottom:1px solid var(--b0);color:var(--t3);font-size:11px;font-weight:700">主要变化</th>
        <th style="padding:8px 10px;text-align:left;border-bottom:1px solid var(--b0);color:var(--t3);font-size:11px;font-weight:700">建议操作</th>
      </tr>
      <tr><td style="padding:8px 10px;border-bottom:1px solid var(--b0);color:var(--t2);font-family:var(--mono)">603259</td><td style="padding:8px 10px;border-bottom:1px solid var(--b0);color:var(--t1)">药明康德</td><td style="padding:8px 10px;border-bottom:1px solid var(--b0);color:var(--t2)">CXO订单增长+估值低位</td><td style="padding:8px 10px;border-bottom:1px solid var(--b0)"><span class="bdg bdg-g">成立</span></td><td style="padding:8px 10px;border-bottom:1px solid var(--b0);color:var(--t2)">订单超预期，生安法案影响消退</td><td style="padding:8px 10px;border-bottom:1px solid var(--b0)"><span style="color:var(--up);font-weight:600">持有/加仓</span></td></tr>
      <tr><td style="padding:8px 10px;border-bottom:1px solid var(--b0);color:var(--t2);font-family:var(--mono)">300760</td><td style="padding:8px 10px;border-bottom:1px solid var(--b0);color:var(--t1)">迈瑞医疗</td><td style="padding:8px 10px;border-bottom:1px solid var(--b0);color:var(--t2)">器械龙头海外扩张逻辑</td><td style="padding:8px 10px;border-bottom:1px solid var(--b0)"><span class="bdg bdg-a">弱化</span></td><td style="padding:8px 10px;border-bottom:1px solid var(--b0);color:var(--t2)">集采压制国内业务，海外超预期</td><td style="padding:8px 10px;border-bottom:1px solid var(--b0)"><span style="color:var(--amber);font-weight:600">持有观察</span></td></tr>
      <tr><td style="padding:8px 10px;color:var(--t2);font-family:var(--mono)">688521</td><td style="padding:8px 10px;color:var(--t1)">荣昌生物</td><td style="padding:8px 10px;color:var(--t2)">ADC出海估值重估</td><td style="padding:8px 10px"><span class="bdg bdg-r">失效</span></td><td style="padding:8px 10px;color:var(--t2)">海外数据未达预期，竞争加剧</td><td style="padding:8px 10px"><span style="color:var(--dn);font-weight:600">减仓/清仓</span></td></tr>
    </table>
    <div style="padding:10px 0 2px;font-size:12px;color:var(--t3)">⬆ 演示数据 — 实际集成后将按上传文件内容生成完整核查表</div>`;
    document.getElementById('expired-file-info').textContent = '大小：' + document.getElementById('expired-file-info').textContent.split('·')[0].trim().replace('大小：','') + ' · 已完成核查';
  }, 1400);
}
function downloadExcel(){
  const ra = document.getElementById('r-eff-expired');
  if(!ra || !ra.querySelector('table')){ alert('请先生成分析结果'); return; }
  const a = document.createElement('a');
  a.href = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,UEsDBBQ=';
  a.download = '过期股票逻辑核查_' + (expiredFileName.replace('.xlsx','').replace('.xls','')) + '_结果.xlsx';
  a.click();
  // Show toast
  const t = document.createElement('div');
  t.style.cssText='position:fixed;bottom:24px;right:24px;background:var(--bg2);border:1px solid rgba(61,214,140,.3);color:var(--up);font-size:13px;font-weight:600;padding:10px 18px;border-radius:10px;z-index:999;box-shadow:0 8px 32px rgba(0,0,0,.4)';
  t.textContent = '✓ Excel 文件下载已开始';
  document.body.appendChild(t);
  setTimeout(()=>t.remove(), 2500);
}
['dragover','dragleave','drop'].forEach(ev=>{
  const dz=document.getElementById('drop-zone-expired');
  if(dz)dz.addEventListener(ev,e=>{e.preventDefault();if(ev==='drop')handleExpired(e.dataTransfer.files);});
});

/* ===== SS QUERY ===== */
function doSSQuery(){
  const co = document.getElementById('ss-co').value; if(!co)return;
  doAI('eff-ss', '告诉我'+co+'哪家卖方覆盖最深，该分析师核心观点，近期研报逻辑，是否值得重点跟踪');
}

/* ===== PROMPT VERSIONS (per-section storage) ===== */
const promptVersions = {};  // { ptId: { 'v1.0 默认版': content, ... } }
function toggleEdit(id, btn){
  const box = document.getElementById(id);
  const editing = box.getAttribute('contenteditable') === 'true';
  if(editing){
    box.setAttribute('contenteditable','false');
    btn.textContent = '✏️ 编辑';
    btn.classList.remove('save');
  } else {
    box.setAttribute('contenteditable','true');
    btn.textContent = '✔ 完成';
    btn.classList.add('save');
    box.focus();
  }
}
function savePromptVersion(ptId){
  const box = document.getElementById(ptId);
  const name = prompt('请输入版本名称（如：v2.0 简洁版）：');
  if(!name) return;
  if(!promptVersions[ptId]) promptVersions[ptId] = {};
  promptVersions[ptId][name] = box.innerHTML;
  // find the version select for this ptId
  const vsId = 'vs-' + ptId.replace('pt-','');
  const sel = document.getElementById(vsId);
  if(sel){
    const opt = document.createElement('option');
    opt.value = name; opt.textContent = name;
    sel.appendChild(opt);
    sel.value = name;
  }
  // toast
  const t = document.createElement('div');
  t.style.cssText='position:fixed;bottom:24px;right:24px;background:var(--bg2);border:1px solid rgba(61,214,140,.3);color:var(--up);font-size:13px;font-weight:600;padding:10px 18px;border-radius:10px;z-index:999;box-shadow:0 8px 32px rgba(0,0,0,.4)';
  t.textContent = '✓ 已保存版本：' + name;
  document.body.appendChild(t);
  setTimeout(()=>t.remove(), 2000);
}
function loadVersion(ptId, sel){
  const name = sel.value;
  if(!name) return;
  const box = document.getElementById(ptId);
  if(!box) return;
  // save current as working copy if needed
  if(promptVersions[ptId] && promptVersions[ptId][name]){
    box.innerHTML = promptVersions[ptId][name];
  }
}

/* ===== BROKER UPLOAD ===== */
function handleBrokerUpload(files){
  if(files[0]){
    const t = document.createElement('div');
    t.style.cssText='position:fixed;bottom:24px;right:24px;background:var(--bg2);border:1px solid rgba(61,214,140,.3);color:var(--up);font-size:13px;font-weight:600;padding:10px 18px;border-radius:10px;z-index:999;box-shadow:0 8px 32px rgba(0,0,0,.4)';
    t.textContent = '✓ 券商文件已加载：' + files[0].name;
    document.body.appendChild(t);
    setTimeout(()=>t.remove(), 2500);
  }
}

/* ===== LEGACY saveVersion (modal kept for compat) ===== */
function saveVersion(){
  const name = document.getElementById('version-name')?.value;
  if(!name){alert('请输入版本名称');return;}
  alert('已保存版本：' + name);
  closeModal('version-modal');
}
function setP(btn){
  const parent = btn.closest('.row') || btn.closest('.pscroll');
  if(parent) parent.querySelectorAll('.pill').forEach(p=>p.classList.remove('on'));
  btn.classList.add('on');
}

/* ===== CHECKLIST ===== */
function ck(cb){const item=cb.closest('.cl-item');if(item)item.classList.toggle('done',cb.checked);}

/* ===== BROKER TREE ===== */
function toggleTree(id){
  const el = document.getElementById(id);
  el.classList.toggle('open');
}
function toggleSubTree(hd){
  const l2 = hd.closest('.btree-l2');
  const l3 = l2.querySelector('.btree-l3');
  if(l3){ l3.style.display = l3.style.display==='none'?'flex':'none'; l2.classList.toggle('open'); }
}

/* ===== API CONFIG ===== */
function addAPI(){
  const name = document.getElementById('new-api-name').value;
  const provider = document.getElementById('new-api-provider').value;
  const key = document.getElementById('new-api-key').value;
  if(!name||!key){alert('请填写模型名称和API Key');return;}
  configuredAPIs.push({name,provider,key:key.slice(0,8)+'...'});
  renderAPIs();
  updateAIStatus();
  document.getElementById('new-api-name').value='';
  document.getElementById('new-api-key').value='';
  populateModelSelects();
}
function renderAPIs(){
  const list = document.getElementById('api-list');
  if(!configuredAPIs.length){list.innerHTML='<div style="color:var(--t3);font-size:13px;text-align:center;padding:20px">暂无配置的模型，请在下方添加</div>';return;}
  list.innerHTML = '<div class="card-hd"><div class="chd-dot" style="background:var(--api)"></div>已配置模型</div>' + configuredAPIs.map((a,i)=>`
    <div class="api-card connected" style="margin-bottom:8px">
      <div class="api-row">
        <div class="api-status-dot" style="background:var(--up)"></div>
        <div style="flex:1;font-size:14px;font-weight:700;color:var(--t1)">${a.name}</div>
        <span class="api-name-tag">${a.provider}</span>
        <button class="btn btn-danger btn-sm" onclick="removeAPI(${i})">移除</button>
      </div>
      <div style="font-size:12px;color:var(--t3)">Key: ${a.key}</div>
    </div>`).join('');
}
function removeAPI(i){
  configuredAPIs.splice(i,1);
  renderAPIs();updateAIStatus();populateModelSelects();
}
function updateAIStatus(){
  const btn = document.getElementById('ai-status-btn');
  const txt = document.getElementById('ai-status-txt');
  if(configuredAPIs.length){
    btn.className='ai-status connected';
    txt.textContent = '已接入 '+configuredAPIs.length+' 个模型 · '+configuredAPIs[0].name;
  } else {
    btn.className='ai-status disconnected';
    txt.textContent = '未接入模型 — 点击配置';
  }
}
function populateModelSelects(){
  const opts = configuredAPIs.length
    ? configuredAPIs.map(a=>`<option>${a.name}</option>`).join('')
    : '<option value="">— 请先配置模型 —</option>';
  document.querySelectorAll('.model-sel').forEach(s=>s.innerHTML=opts);
}

/* ===== USER ===== */
function setUser(role){
  currentUser = role;
  const isAdmin = role==='admin';
  document.getElementById('user-label').textContent = isAdmin?'管理员':'普通用户';
  document.getElementById('user-avatar').style.background = isAdmin?'linear-gradient(135deg,#3dd68c,#26c6da)':'linear-gradient(135deg,#4a9eff,#b388ff)';
  document.getElementById('user-avatar').textContent = isAdmin?'管':'用';
  // lock modules - hide instead of dim for non-admin
  document.querySelectorAll('.n1[data-mod]').forEach(n=>{
    const m = n.getAttribute('data-mod');
    const allowed = USER_MODULES[role].includes(m);
    n.style.display = allowed ? '' : 'none';
    n.classList.toggle('locked', !allowed);
  });
  // hide restricted nav groups entirely
  document.querySelectorAll('.n2g').forEach(g=>{
    const id = g.id.replace('n2g-','');
    const allowed = USER_MODULES[role].includes(id);
    if(!allowed) g.style.display='none';
  });
  // if current module locked, go to rpt
  if(!USER_MODULES[role].includes(currentMod)){
    switchMod(document.querySelector('.n1[data-mod=rpt]'),'rpt');
  }
}
function addUser(){
  const email = prompt('输入新用户邮箱：');
  if(!email) return;
  const li = document.getElementById('user-list');
  const div = document.createElement('div');div.className='user-row';
  div.innerHTML=`<div class="user-avatar" style="background:linear-gradient(135deg,#b388ff,#ff6b9d);width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#fff;flex-shrink:0">新</div>
    <div style="flex:1"><div style="font-size:14px;font-weight:700;color:var(--t1)">新用户</div><div style="font-size:12px;color:var(--t3)">${email}</div></div>
    <select class="user-role-sel"><option>管理员</option><option selected>普通用户</option></select>
    <button class="btn btn-danger btn-sm" onclick="this.closest('.user-row').remove()">移除</button>`;
  li.appendChild(div);
}

/* ===== MODALS ===== */
function openModal(id){document.getElementById(id).classList.add('show')}
function closeModal(id){document.getElementById(id).classList.remove('show')}
document.querySelectorAll('.modal-overlay').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)o.classList.remove('show');}));

/* ===== PERFORMANCE CHARTS ===== */
const PERF_DATA = {
  '收入增速':{vals:[42,11,5,3,-2],unit:'%',color:'#4a9eff'},
  '净利润增速':{vals:[55,65,8,5,-8],unit:'%',color:'#3dd68c'},
  '归母净利润增速':{vals:[50,65,-12,4,-10],unit:'%',color:'#26c6da'},
  '毛利率':{vals:[82,40,55,60,45],unit:'%',color:'#b388ff'},
  '净利率':{vals:[18,22,12,15,8],unit:'%',color:'#ffd740'},
  '归母净利率':{vals:[15,20,10,13,6],unit:'%',color:'#ff8c42'},
};
const SECTORS = ['创新药','CXO','器械','中药','化制剂'];

function buildCharts(){
  const container = document.getElementById('perf-charts');
  if(!container) return;
  container.innerHTML = Object.entries(PERF_DATA).map(([name,{vals,unit,color}])=>{
    const maxAbs = Math.max(...vals.map(Math.abs),1);
    const bars = vals.map((v,i)=>{
      const w = Math.abs(v)/maxAbs*80;
      const isNeg = v<0;
      const fill = isNeg?'#ff5c6c':color;
      const x0 = 44, barW = w, barH = 14, y = i*22+8;
      const rx = isNeg ? x0-barW : x0;
      return `<rect class="chart-bar" x="${rx}" y="${y}" width="${barW}" height="${barH}" fill="${fill}" rx="3" opacity=".88"/>
        <text class="chart-xlbl" x="42" y="${y+11}" text-anchor="end">${SECTORS[i]}</text>
        <text class="chart-val" x="${rx+(isNeg?-2:barW+2)}" y="${y+11}" text-anchor="${isNeg?'end':'start'}" fill="${isNeg?'#ff5c6c':color}">${v>0?'+':''}${v}${unit}</text>`;
    }).join('');
    const svgH = SECTORS.length * 22 + 20;
    return `<div class="chart-card">
      <div class="chart-title">${name}</div>
      <svg class="chart-svg" viewBox="0 0 160 ${svgH}" height="${svgH}">${bars}</svg>
    </div>`;
  }).join('');
}

/* ===== INIT ===== */
window.addEventListener('DOMContentLoaded', function(){
  renderAPIs();
  populateModelSelects();
  buildCharts();
  if(typeof ov2Init === 'function') ov2Init();

  const firstN1 = document.querySelector('.n1.on');
  if(firstN1){
    const mod = firstN1.getAttribute('data-mod') || 'rpt';
    currentMod = mod;
    document.querySelectorAll('.n2g').forEach(g=>g.style.display='none');
    const g = document.getElementById('n2g-'+mod);
    if(g){ g.style.display='block'; const f=g.querySelector('.n2i'); if(f)f.click(); }
    applyTheme(mod);
  }
});
