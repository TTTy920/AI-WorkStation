let ov2L3=null, ov2M='rev';
const OV2_L2C={'中药Ⅱ':'#3dd68c','化学制药':'#4a9eff','医疗器械':'#ffb74d','医疗服务':'#b388ff','医药商业':'#26c6da','生物制品':'#ff8c42'};

/* ---- sidebar ---- */
function ov2BuildSidebar(){
  const sb=document.getElementById('ov2-sidebar'); if(!sb) return;
  let html='',firstL3=null;
  Object.entries(OV_DATA.hier).sort().forEach(([l2,l3s])=>{
    const dc=OV2_L2C[l2]||'#8891a8';
    html+=`<div class="ov2-l2-hd"><div class="ov2-l2-dot" style="background:${dc}"></div>${l2}</div>`;
    l3s.forEach(l3=>{
      if(!firstL3) firstL3=l3;
      html+=`<button class="ov2-l3-btn" onclick="ov2SelectL3(this,'${l3}')">${l3}</button>`;
    });
  });
  sb.innerHTML=html; ov2L3=firstL3;
  const f=sb.querySelector('.ov2-l3-btn'); if(f) f.classList.add('on');
}
function ov2SelectL3(btn,l3){
  document.querySelectorAll('.ov2-l3-btn').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on'); ov2L3=l3; ov2Render();
}
function ov2Metric(btn){
  document.querySelectorAll('.ov2-metric').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on'); ov2M=btn.dataset.m; ov2Render();
}
function ov2GetVal(c,q){ return c[ov2M]?.[q]; }

/* ---- percentile-based color (no white, dark neutral) ---- */
function ov2MakeColorFn(values){
  const isGrowth = ov2M==='rev_yoy'||ov2M==='np_yoy';
  // Soft-log scale: maps val to 0..1 intensity
  // so that 10%->~0.33, 30%->~0.60, 100%->~0.90, prevents all-deep-red
  function intensity(val){
    const cap = isGrowth ? 100 : 10;
    const v = Math.min(Math.abs(val), cap*3);
    // log scale: ln(1+v/cap) / ln(4)  → 0 at v=0, ~1 at v=cap, soft beyond
    return Math.min(1, Math.log(1 + v/cap) / Math.log(4));
  }
  return function(val){
    if(val==null||val===undefined) return 'background:#2d3040;color:#555';
    const t = intensity(val);
    let r,g,b;
    if(val > 0){
      // neutral(45,48,62) → light red(200,100,100) → deep red(175,25,25)
      r = Math.round(45 + t*(175-45));
      g = Math.round(48 + t*0.4*(100-48) - t*(100-25));
      b = Math.round(62 + t*0.4*(100-62) - t*(100-25));
      // simplify: linear from neutral to deep red
      r = Math.round(45 + t*130);
      g = Math.round(48 - t*23);
      b = Math.round(62 - t*37);
    } else if(val < 0){
      // neutral → deep green(20,125,55)
      r = Math.round(45 - t*25);
      g = Math.round(48 + t*77);
      b = Math.round(62 - t*7);
    } else {
      r=45; g=48; b=62;
    }
    r=Math.max(0,Math.min(255,r));
    g=Math.max(0,Math.min(255,g));
    b=Math.max(0,Math.min(255,b));
    const lum=0.299*r+0.587*g+0.114*b;
    return `background:rgb(${r},${g},${b});color:${lum>90?'#eef0f8':'#eef0f8'}`;
  };
}

function ov2Fmt(val){
  if(val==null) return '—';
  const s=val>0?'+':'';
  return (ov2M==='rev'||ov2M==='np')
    ?(Math.abs(val)>=1000?s+(val/100).toFixed(0)+'k%':s+Math.round(val)+'%')
    :s+val;
}

function ov2Render(){
  const main=document.getElementById('ov2-main'), info=document.getElementById('ov2-info');
  if(!main||!ov2L3) return;
  const quarters=OV_DATA.q;
  const companies=OV_DATA.c.filter(c=>c.l3===ov2L3);
  if(!companies.length){main.innerHTML='<div style="color:var(--t3);padding:40px;text-align:center">暂无数据</div>';return;}

  // Gather ALL values across all companies+quarters for percentile calc
  const allVals=[];
  companies.forEach(c=>quarters.forEach(q=>{const v=ov2GetVal(c,q);if(v!=null)allVals.push(v);}));
  const colorFn=ov2MakeColorFn(allVals);

  const lastQ=[...quarters].reverse().find(q=>companies.some(c=>ov2GetVal(c,q)!=null))||quarters[quarters.length-1];
  const sorted=[...companies].sort((a,b)=>{
    const av=ov2GetVal(a,lastQ),bv=ov2GetVal(b,lastQ);
    if(av==null&&bv==null)return 0;if(av==null)return 1;if(bv==null)return -1;return bv-av;
  });
  const n=sorted.length;
  const fs=n>80?7:n>55?8:n>35?9:n>20?10:11;
  const pad=n>55?'1px 0':'3px 1px';
  const ncw=n>55?60:68;
  const qLabels=quarters.map(q=>q.slice(2,4)+q.slice(4));

  let html=`<div class="ov2-tbl-wrap"><table class="ov2-tbl" style="font-size:${fs}px;line-height:1.2">
    <colgroup><col style="width:${ncw}px">`;
  quarters.forEach(()=>html+='<col>');
  html+=`</colgroup><thead><tr><th class="nc">公司</th>`;
  qLabels.forEach((q,i)=>html+=`<th style="${i===qLabels.length-1?'color:var(--t1);font-weight:700':''}">${q}</th>`);
  html+=`</tr></thead><tbody>`;
  sorted.forEach(c=>{
    html+=`<tr><td class="nc" style="max-width:${ncw}px;padding:${pad}" title="${c.name} ${c.code}">${c.name}</td>`;
    quarters.forEach((q,i)=>{
      const val=ov2GetVal(c,q);
      const isl=i===quarters.length-1;
      html+=`<td style="${colorFn(val)};padding:${pad}${isl?';font-weight:700':''}">${ov2Fmt(val)}</td>`;
    });
    html+=`</tr>`;
  });
  html+=`</tbody></table></div>`;
  main.innerHTML=html;

  const ml={'rev':'收入增速','np':'归母利润增速','gm':'毛利率变化','npm':'净利率变化'}[ov2M];
  if(info) info.innerHTML=`<span style="color:var(--t2);font-weight:700">${ov2L3}</span><span>${ml}</span><span>${n}家</span><span>深红=高增 深绿=下滑 · 百分位着色</span>`;
}
function ov2Init(){ov2BuildSidebar();ov2Render();}








/* ===== FINANCIAL TABLE ===== */
function finLoad(){
  const inp=document.getElementById('fin-inp').value.trim(); if(!inp) return;
  document.getElementById('fin-body').innerHTML='<div style="color:var(--t3);padding:40px;text-align:center">加载中...</div>';
  const q=inp.replace(/\.(SZ|SH|BJ)$/i,'').toLowerCase();
  const co=OV_DATA.c.find(c=>
    c.code.replace(/\.(SZ|SH|BJ)$/i,'').toLowerCase()===q || c.name.includes(inp)
  );
  if(!co){
    document.getElementById('fin-body').innerHTML=`<div style="color:var(--dn);padding:40px;text-align:center">未找到"${inp}"，请检查代码或简称</div>`;
    return;
  }
  const fin=FIN_DATA.f[co.code];
  if(!fin){
    document.getElementById('fin-body').innerHTML=`<div style="color:var(--dn);padding:40px;text-align:center">暂无 ${co.name} 的财报数据</div>`;
    return;
  }
  const chip=document.getElementById('fin-chip');
  chip.innerHTML=`<div style="width:32px;height:32px;border-radius:8px;background:linear-gradient(135deg,#ff6b9d,#b388ff);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;color:#fff">${co.name[0]}</div>
    <div><div style="font-size:14px;font-weight:700;color:var(--t1)">${co.name}</div>
    <div style="font-size:11px;color:var(--t3)">${co.code} · ${co.l2} · ${co.l3}</div></div>`;
  document.getElementById('fin-coinfo').style.display='flex';

  const quarters=FIN_DATA.q;
  const years=['2023','2024','2025'];

  // Which quarters are available for each year
  function availQs(yr){
    return ['Q1','Q2','Q3','Q4']
      .map(q=>yr+q)
      .filter(q=>fin.rv&&fin.rv[q]!=null);
  }

  // Sum only available quarters in a year
  function annSum(data,yr){
    const qs=availQs(yr);
    const vals=qs.map(q=>data[q]).filter(v=>v!=null);
    return vals.length ? vals.reduce((a,b)=>a+b,0) : null;
  }
  // Sum SAME quarters of prev year (for partial-year YoY)
  function annSumSame(data,yr){
    const qs=availQs(yr); // e.g. 2025: Q1,Q2,Q3
    const prevYr=String(parseInt(yr)-1);
    const vals=qs.map(q=>{ const pq=prevYr+q.slice(4); return data[pq]; }).filter(v=>v!=null);
    return vals.length===qs.length ? vals.reduce((a,b)=>a+b,0) : null;
  }
  function annAvg(data,yr){
    const qs=availQs(yr);
    const vals=qs.map(q=>data[q]).filter(v=>v!=null);
    return vals.length ? vals.reduce((a,b)=>a+b,0)/vals.length : null;
  }
  function annAvgSame(data,yr){
    const qs=availQs(yr);
    const prevYr=String(parseInt(yr)-1);
    const vals=qs.map(q=>data[prevYr+q.slice(4)]).filter(v=>v!=null);
    return vals.length===qs.length ? vals.reduce((a,b)=>a+b,0)/vals.length : null;
  }

  // Build annual data
  const annData={};
  years.forEach(yr=>{
    const qs=availQs(yr);
    const isPartial = !qs.includes(yr+'Q4');
    const lastQ=qs.length ? qs[qs.length-1] : null;
    const label=isPartial&&lastQ ? lastQ.slice(2,4)+lastQ.slice(4)+'累计' : yr+'A';

    const rv_sum=annSum(fin.rv,yr);
    const nv_sum=annSum(fin.nv,yr);
    const ev_sum=annSum(fin.ev||{},yr);
    const ov_sum=annSum(fin.ov||{},yr);
    const iv_sum=annSum(fin.iv||{},yr);
    const gv_avg=annAvg(fin.gv,yr);
    const mv_val=rv_sum&&nv_sum!=null ? Math.round(nv_sum/rv_sum*1000)/10 : null;

    // YoY: compare with SAME quarters of previous year
    const rv_prev=annSumSame(fin.rv,yr);
    const nv_prev=annSumSame(fin.nv,yr);
    const ev_prev=annSumSame(fin.ev||{},yr);
    const gv_prev=annAvgSame(fin.gv,yr);

    const rv_yoy=rv_sum!=null&&rv_prev ? Math.round((rv_sum/rv_prev-1)*100) : null;
    const nv_yoy=nv_sum!=null&&nv_prev&&nv_prev!==0 ? Math.round((nv_sum/nv_prev-1)*100) : null;
    const ev_yoy=ev_sum!=null&&ev_prev&&ev_prev!==0 ? Math.round((ev_sum/ev_prev-1)*100) : null;
    const gv_chg=gv_avg!=null&&gv_prev!=null ? Math.round(gv_avg-gv_prev) : null;

    const mv_prev_rv=annSumSame(fin.rv,yr); const mv_prev_nv=annSumSame(fin.nv,yr);
    const nv_sum_prev=nv_prev; const rv_sum_prev=rv_prev;
    const mv_prev_val=rv_sum_prev&&nv_sum_prev!=null ? nv_sum_prev/rv_sum_prev*100 : null;
    const mv_chg=mv_val!=null&&mv_prev_val!=null ? Math.round((mv_val-mv_prev_val)*10)/10 : null;

    annData[yr]={rv:rv_sum,nv:nv_sum,ev:ev_sum,ov:ov_sum,iv:iv_sum,
                 gv:gv_avg,mv:mv_val,rv_yoy,nv_yoy,ev_yoy,gv_chg,mv_chg,
                 label,isPartial};
  });

  // ── Formatting ──────────────────────────────────────────────────────────
  // Font: use system monospace for numbers, sans for labels
  // Red=positive, Green=negative (Chinese convention)
  function fmtN(n,dp=1){ return n==null?'—':n.toFixed(dp); }

  function yoyTd(n,extraCls=''){
    if(n==null) return `<td class="fin-neu ${extraCls}">—</td>`;
    const up=n>0, cls=up?'fin-up':'fin-dn';
    const s=up?'+':'';
    const disp=Math.abs(n)>=1000?s+(n/100).toFixed(0)+'k%':s+n+'%';
    return `<td class="${cls} ${extraCls}">${disp}</td>`;
  }
  function ppTd(n,extraCls=''){
    if(n==null) return `<td class="fin-neu ${extraCls}">—</td>`;
    const up=n>0, cls=up?'fin-up':'fin-dn';
    return `<td class="${cls} ${extraCls}">${up?'+':''}${n}</td>`;
  }
  function numTd(val,dp=1,extraCls=''){
    if(val==null) return `<td class="${extraCls}">—</td>`;
    const n=parseFloat(val.toFixed(dp));
    const disp=n<0?`(${Math.abs(n).toFixed(dp)})`:n.toFixed(dp);
    return `<td class="${extraCls}">${disp}</td>`;
  }

  function qYoyTd(data,q,isLast=false){
    const c=isLast?'cur':''; return yoyTd(data[q],c);
  }
  function qPpTd(data,q,isLast=false){
    const c=isLast?'cur':''; return ppTd(data[q],c);
  }
  function qNumTd(data,q,dp=1,isLast=false){
    const c=isLast?'cur':''; return numTd(data[q],dp,c);
  }

  const lastQ=quarters[quarters.length-1];
  const nCols=quarters.length+1+years.length;

  function secHd(label,icon){
    return `<tr class="sec-hd"><td colspan="${nCols}" style="text-align:right;padding-right:14px">${icon}&nbsp;${label}</td></tr>`;
  }
  // Gap row between quarterly and annual sections
  function gapTh(){ return '<th class="ann-sep"></th>'; }
  function gapTd(){ return '<td class="ann-sep"></td>'; }

  const qLabels=quarters.map(q=>q.slice(2,4)+q.slice(4));

  let html=`<table class="fin-tbl"><thead><tr>
    <th class="lh" style="min-width:130px">指标 (亿元)</th>`;
  qLabels.forEach((q,i)=>html+=`<th${i===qLabels.length-1?' class="cur"':''}>${q}</th>`);
  html+=gapTh();
  years.forEach(yr=>html+=`<th class="ann-col">${annData[yr].label}</th>`);
  html+=`</tr></thead><tbody>`;

  // ── 利润表 ──
  html+=secHd('利润表','📊');

  // Revenue
  html+=`<tr class="hi"><td class="lh">销售收入</td>`;
  quarters.forEach((q,i)=>html+=qNumTd(fin.rv,q,1,i===quarters.length-1));
  html+=gapTd();
  years.forEach(yr=>html+=numTd(annData[yr].rv,1,'ann-col'));
  html+=`</tr><tr class="sub"><td class="lh sub">yoy</td>`;
  quarters.forEach((q,i)=>html+=qYoyTd(fin.ry,q,i===quarters.length-1));
  html+=gapTd();
  years.forEach(yr=>html+=yoyTd(annData[yr].rv_yoy,'ann-col'));
  html+=`</tr>`;

  // Gross margin
  html+=`<tr><td class="lh">毛利率 (%)</td>`;
  quarters.forEach((q,i)=>html+=qNumTd(fin.gv,q,1,i===quarters.length-1));
  html+=gapTd();
  years.forEach(yr=>html+=numTd(annData[yr].gv,1,'ann-col'));
  html+=`</tr><tr class="sub"><td class="lh sub">YoY变化(pp)</td>`;
  quarters.forEach((q,i)=>html+=qPpTd(fin.gy,q,i===quarters.length-1));
  html+=gapTd();
  years.forEach(yr=>html+=ppTd(annData[yr].gv_chg,'ann-col'));
  html+=`</tr>`;

  // Net profit
  html+=`<tr class="hi"><td class="lh">归母净利润</td>`;
  quarters.forEach((q,i)=>html+=qNumTd(fin.nv,q,1,i===quarters.length-1));
  html+=gapTd();
  years.forEach(yr=>html+=numTd(annData[yr].nv,1,'ann-col'));
  html+=`</tr><tr class="sub"><td class="lh sub">归母净利率(%)</td>`;
  quarters.forEach((q,i)=>html+=qNumTd(fin.mv,q,1,i===quarters.length-1));
  html+=gapTd();
  years.forEach(yr=>html+=numTd(annData[yr].mv,1,'ann-col'));
  html+=`</tr><tr class="sub"><td class="lh sub">yoy</td>`;
  quarters.forEach((q,i)=>html+=qYoyTd(fin.ny,q,i===quarters.length-1));
  html+=gapTd();
  years.forEach(yr=>html+=yoyTd(annData[yr].nv_yoy,'ann-col'));
  html+=`</tr>`;

  // Deducted net profit
  if(fin.ev){
    html+=`<tr class="hi"><td class="lh">扣非归母净利润</td>`;
    quarters.forEach((q,i)=>html+=qNumTd(fin.ev,q,1,i===quarters.length-1));
    html+=gapTd();
    years.forEach(yr=>html+=numTd(annData[yr].ev,1,'ann-col'));
    html+=`</tr><tr class="sub"><td class="lh sub">yoy</td>`;
    quarters.forEach((q,i)=>html+=qYoyTd(fin.ey,q,i===quarters.length-1));
    html+=gapTd();
    years.forEach(yr=>html+=yoyTd(annData[yr].ev_yoy,'ann-col'));
    html+=`</tr>`;
  }

  // ── 现金流量表 ──
  if(fin.ov||fin.iv){
    html+=secHd('现金流量表','💵');
    if(fin.ov){
      html+=`<tr class="hi"><td class="lh">经营现金流</td>`;
      quarters.forEach((q,i)=>html+=qNumTd(fin.ov,q,1,i===quarters.length-1));
      html+=gapTd();
      years.forEach(yr=>html+=numTd(annData[yr].ov,1,'ann-col'));
      html+=`</tr>`;
    }
    if(fin.iv){
      html+=`<tr class="hi"><td class="lh">投资现金流</td>`;
      quarters.forEach((q,i)=>html+=qNumTd(fin.iv,q,1,i===quarters.length-1));
      html+=gapTd();
      years.forEach(yr=>html+=numTd(annData[yr].iv,1,'ann-col'));
      html+=`</tr>`;
    }
  }

  html+=`</tbody></table>`;
  html+=`<div style="font-size:11px;color:var(--t3);margin-top:10px;font-family:var(--sans)">单位：亿元 · 季度数据已拆分 · 括号表示负值 · 来源：SW医药生物数据库</div>`;
  document.getElementById('fin-body').innerHTML=html;
}


