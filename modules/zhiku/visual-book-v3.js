/* 智库 · 图解全书 V3，插件与网页共用。只使用导入的书籍资料，不预设学科或多本书。 */
(function (global) {
  "use strict";
  const CSS = String.raw`
.sb-root .sb-v3{color:#342f2a;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}
.sb-root .sb-v3 *{box-sizing:border-box}
.sb-root .sb-v3 button,.sb-root .sb-v3 input{font:inherit}
.sb-root .sb-v3 button{cursor:pointer}
.sb-root .sb-v3 button:focus-visible,.sb-root .sb-v3 input:focus-visible{outline:2px solid #a96a4d;outline-offset:2px}
.sb-root .sb-v3-head{border:1px solid #e9dfd4;border-radius:18px 18px 0 0;background:#fffcf8;padding:23px 26px 19px}
.sb-root .sb-v3-eyebrow{font-size:11px;color:#a16b51;font-weight:700;letter-spacing:1px}
.sb-root .sb-v3-head h2{font:700 clamp(23px,2vw,30px) "Songti SC","Noto Serif CJK SC",serif;margin:6px 0 8px;color:#322b25}
.sb-root .sb-v3-head p{margin:0;color:#7e7368;font-size:12px;line-height:1.8}
.sb-root .sb-v3-tabs{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:12px 16px;background:#faf6f0;border:1px solid #e9dfd4;border-top:0}
.sb-root .sb-v3-tabs button{border:1px solid transparent;background:transparent;color:#7f7064;border-radius:10px;padding:10px 14px;white-space:nowrap;font-size:13px;font-weight:600}
.sb-root .sb-v3-tabs button:hover{background:#f2e6db}
.sb-root .sb-v3-tabs button.is-active{background:#6d5142;border-color:#6d5142;color:#fff}
.sb-root .sb-v3-tabs button.is-legacy{margin-left:auto;color:#97634d;border-color:#d7c7b9;background:#fffdf8}
.sb-root .sb-v3-help{font-size:12px;padding:11px 19px;color:#8d7767;border:1px solid #e9dfd4;border-top:0;background:#fffefa;line-height:1.7}
.sb-root .sb-v3-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px 15px;background:#fffdf9;border:1px solid #e9dfd4;border-top:0}
.sb-root .sb-v3-toolbar input{background:#fff;border:1px solid #e4d9cb;border-radius:9px;color:#41362e;padding:10px 12px;min-width:155px;flex:1;font-size:13px}
.sb-root .sb-v3-toolbar .sb-v3-mini{border:1px solid #e6d9c9;border-radius:9px;padding:9px 12px;background:#fff;color:#675549;font-size:13px}
.sb-root .sb-v3-toolbar .sb-v3-mini:hover{background:#f5eee5}
.sb-root .sb-v3-stage{display:grid;grid-template-columns:minmax(0,1fr) minmax(290px,30%);min-height:0;border:1px solid #e9dfd4;border-top:0;background:#fffefa;border-radius:0 0 18px 18px;overflow:hidden}
.sb-root .sb-v3-stage.is-closed{grid-template-columns:minmax(0,1fr)}
.sb-root .sb-v3-canvas{position:relative;min-height:690px;overflow:hidden;touch-action:none;background:radial-gradient(ellipse at 50% 43%,#fffdfa 0%,#faf7f1 62%,#f5f0e8 100%)}
.sb-root .sb-v3-viewport{position:absolute;width:1080px;height:700px;left:0;top:0;transform-origin:0 0}
.sb-root .sb-v3-lines{position:absolute;inset:0;width:1080px;height:700px;overflow:visible}
.sb-root button.sb-v3-card{display:block!important;position:absolute!important;box-sizing:border-box!important;width:260px!important;max-width:260px!important;height:auto!important;min-height:126px!important;max-height:186px!important;padding:17px 18px!important;overflow:hidden!important;white-space:normal!important;text-align:left!important;vertical-align:top!important;background:#fffefa!important;border:1px solid #e2d9cb!important;border-left:3px solid var(--sb-v3-accent,#be8b6b)!important;border-radius:15px!important;box-shadow:0 9px 26px rgba(76,52,36,.075)!important;color:#362c26!important;transition:border-color .18s,box-shadow .18s,opacity .18s}
.sb-root button.sb-v3-card:hover,.sb-root button.sb-v3-card.is-selected{border-color:#b07859!important;box-shadow:0 8px 28px #9e67472b!important}
.sb-root .sb-v3-card.is-dim{opacity:.24}
.sb-root button.sb-v3-card strong{display:block!important;max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere!important;word-break:break-word!important;font-weight:700!important;color:#3c2f27!important;font-size:16px!important;line-height:1.45!important}
.sb-root button.sb-v3-card small{display:-webkit-box!important;-webkit-box-orient:vertical!important;-webkit-line-clamp:4!important;max-width:100%!important;max-height:6em!important;margin:8px 0 0!important;overflow:hidden!important;white-space:normal!important;overflow-wrap:anywhere!important;word-break:break-word!important;color:#74685f!important;font-size:13px!important;line-height:1.5!important}
.sb-root button.sb-v3-card .sb-v3-index{display:block!important;max-width:100%!important;white-space:normal!important;font-size:11px!important;color:#a46b4f!important;margin-bottom:7px!important;font-weight:700!important}
.sb-root button.sb-v3-card.is-core{width:280px!important;max-width:280px!important;min-height:150px!important;text-align:center!important;background:#f4e6db!important;border:1px solid #caa187!important;border-radius:18px!important;padding:22px 20px!important}
.sb-root button.sb-v3-card.is-core strong{font-family:"Songti SC",serif!important;font-size:24px!important;line-height:1.4!important}
.sb-root button.sb-v3-card.is-core small{font-size:13px!important;color:#6f5244!important}
.sb-root button.sb-v3-card.is-method{background:#f5f9f4!important;border-left-color:#88a58a!important}
.sb-root button.sb-v3-card.is-source{background:#f8f5fc!important;border-left-color:#a28bba!important}
.sb-root .sb-v3-inspector{min-height:0;max-height:calc(100vh - 180px);overflow:auto;border-left:1px solid #e7ded4;background:#fffdfa;padding:22px 24px 27px}
.sb-root .sb-v3-inspector h3{margin:5px 0 10px;color:#382c24;font:700 22px "Songti SC",serif;line-height:1.5}
.sb-root .sb-v3-inspector p{font-size:14px;line-height:1.85;color:#5e554c;margin:9px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.sb-root .sb-v3-inspector .sb-v3-label{font-size:12px;font-weight:700;color:#a57357;letter-spacing:.4px;display:block;margin:18px 0 5px}
.sb-root .sb-v3-inspector .sb-v3-divider{height:1px;background:#eae4dd;margin:17px 0}
.sb-root .sb-v3-inspector .sb-v3-source{padding:11px 12px;background:#f4eee7;border-radius:9px;color:#766253;font-size:11px;line-height:1.75}
.sb-root .sb-v3-inspector .sb-v3-action{width:100%;padding:10px 12px;text-align:center;background:#906248;color:#fff;border:0;border-radius:9px;font-size:12px;margin-top:13px}
.sb-root .sb-v3-inspector .sb-v3-action:hover{background:#754a33}
.sb-root .sb-v3-inspector .sb-v3-subaction{margin-top:7px;background:#fff!important;color:#916346!important;border:1px solid #d8c5b6!important}
.sb-root .sb-v3-inspector .sb-v3-item{display:block;background:#fbf7f2;border:1px solid #e8ddd2;color:#655446;padding:9px 10px;border-radius:8px;margin:7px 0;width:100%;text-align:left;font-size:12px;line-height:1.5}
.sb-root .sb-v3-empty{padding:65px 32px;text-align:center;color:#786a5e;line-height:1.9;max-width:560px;margin:auto}
.sb-root .sb-v3-empty strong{display:block;color:#44392f;font-size:18px;margin-bottom:8px}
.sb-root .sb-v3-empty p{font-size:12px;line-height:1.9}
.sb-root .sb-v3-empty button{background:#7a5846;border:0;border-radius:9px;color:white;padding:10px 18px;margin-top:12px}
.sb-root .sb-v3-status{position:absolute;left:14px;bottom:13px;border:1px solid #e8e0d7;background:#fffdf9e9;border-radius:18px;padding:7px 12px;color:#958477;font-size:12px;pointer-events:none;max-width:calc(100% - 28px)}
.sb-root .sb-v3-legacy{background:#fffefa;padding:10px;min-height:480px;border:1px solid #e9dfd4;border-top:0}
.sb-root .sb-v3-edge{pointer-events:stroke;cursor:pointer}
.sb-root .sb-v3-edge:hover{stroke:#a96a4d;stroke-width:4}
.sb-root .sb-v3-card.is-neighbor{border-color:#b07859}
.sb-root .sb-v3-card.is-hidden{display:none}
.sb-root .sb-v3-inspector-close{float:right;border:1px solid #dfd1c3;background:#fff;border-radius:7px;padding:4px 8px;color:#765c49}
.sb-root .sb-v3-top-note{font-size:11px;color:#947b6b;padding:4px 0}
@container sb-content (max-width:900px){.sb-root .sb-v3-stage{grid-template-columns:minmax(0,1fr)}.sb-root .sb-v3-inspector{border-left:0;border-top:1px solid #e7ded4;min-height:auto;max-height:360px}.sb-root .sb-v3-toolbar input{flex-basis:100%}.sb-root .sb-v3-status{display:none}}
@media(max-width:900px){.sb-root .sb-v3-stage{grid-template-columns:minmax(0,1fr)}.sb-root .sb-v3-inspector{border-left:0;border-top:1px solid #e7ded4;min-height:auto;max-height:360px}.sb-root .sb-v3-status{display:none}}
`;
  function ensureStyle() {
    let el = document.getElementById("sb-visual-book-v3-style");
    if (!el) {
      el = document.createElement("style");
      el.id = "sb-visual-book-v3-style";
      document.head.appendChild(el);
    }
    el.textContent = CSS;
  }
  function element(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = String(text);
    return el;
  }
  function short(text, length) {
    const s = String(text || "").replace(/\s+/g, " ").trim();
    return s.length > length ? s.slice(0, length - 1) + "…" : s;
  }
  function norm(s) { return String(s || "").replace(/[\s《》，、：:（）()【】\-_]/g, "").toLowerCase(); }
  function pointNodes(book) {
    const result = [];
    (book.chapters || []).forEach((chapter, ci) => {
      (chapter.pts || []).forEach((p, pi) => {
        if (!p || !p.k) return;
        result.push({ id: "p:" + book.id + ":" + ci + ":" + pi, type: "point", label: p.k, desc: p.d || p.one || "", chapter, ci, pi, point: p, book });
      });
    });
    return result;
  }
  function terms(s) {
    const raw=String(s||"").toLowerCase().match(/[\u3400-\u9fff]{2,}|[a-z0-9]{3,}/g)||[];
    const out=new Set();
    for(const word of raw){
      if(/^[\u3400-\u9fff]+$/.test(word) && word.length>4){for(let i=0;i<word.length-1;i++)out.add(word.slice(i,i+2));}
      else out.add(word);
    }
    return [...out].filter(w=>!new Set(["什么","如何","怎么","为什么","我们","这个","一个","以及","进行","可以","需要","问题","理解","自己","因为","通过","时候","the","and"]).has(w));
  }
  function matchingPoints(question,points,limit){
    const keys=terms(question);if(!keys.length)return [];
    return points.map(n=>{
      const label=String(n.label).toLowerCase(),body=[n.desc,n.chapter?.t,n.chapter?.summary].join(" ").toLowerCase();
      const hits=keys.filter(k=>label.includes(k)||body.includes(k));
      return {...n,score:hits.reduce((s,k)=>s+(label.includes(k)?5:1),0),hits};
    }).filter(n=>n.score>0).sort((a,b)=>b.score-a.score).slice(0,limit||6);
  }
  function getSource(point,book){
    const s=point?.source;
    return s?.status==="verified" && s.sourceId===book?.source?.id && Number.isInteger(s.chapterIndex) && Number.isInteger(s.start) && String(s.quote||"").trim()?s:null;
  }
  function assemble(book,allBooks,mode,question,expanded=new Set()) {
    const nodes=[],edges=[],points=pointNodes(book),chapters=book.chapters||[];
    const add=(node,x,y,extra={})=>{const n={...node,x,y,...extra};nodes.push(n);return n;};
    const connect=(a,b,label,reason,kind="structure")=>edges.push({a:a.id,b:b.id,label,reason,kind});
    const ov=book.overview||{};
    if(mode==="whole"){
      const center=add({id:"core",type:"book",label:book.title,desc:ov.insight||ov.problem||"全书尚无总览",book},428,260,{core:true});
      const overviewTerms=terms([ov.insight,ov.problem].join(" "));
      const ranked=points.map(n=>({...n,rank:overviewTerms.reduce((s,k)=>s+(String(n.label).includes(k)?3:String(n.desc).includes(k)?1:0),0)+chapters.reduce((s,c)=>s+(String(c.summary||"").includes(n.label)?2:0),0)+(n.desc?1:0)})).sort((a,b)=>b.rank-a.rank);
      const chosen=[],usedCh=new Set(),usedName=new Set();
      for(const n of ranked){if(chosen.length>=6)break;const key=norm(n.label);if(usedCh.has(n.ci)||usedName.has(key))continue;chosen.push(n);usedCh.add(n.ci);usedName.add(key);}
      if(!chosen.length)chapters.slice(0,6).forEach((c,ci)=>chosen.push({id:"ch:"+ci,type:"chapter",label:c.t,desc:c.summary||"",chapter:c,ci,book}));
      const spots=[[50,50],[420,20],[805,50],[805,420],[420,530],[50,420]];
      chosen.forEach((item,i)=>{
        const n=add(item,...spots[i],{index:"书内主张 "+(i+1),accent:["#b97865","#7b9b89","#8096b0","#b9996d","#a38dab","#879e9b"][i],mainline:true});
        connect(center,n,"全书结构","该观点来自《"+(item.chapter?.t||"本书")+"》的拆解资料。未推断观点之间的因果关系。");
        if(expanded.has(n.id)){
          const related=points.filter(p=>p.ci===item.ci&&p.id!==n.id).slice(0,2);
          related.forEach((p,j)=>{const child=add(p,n.x+(n.x<400?105:-105),n.y+(j+1)*103,{index:"同章知识",accent:"#a8a19a"});connect(n,child,"同章","两项知识均记录于《"+p.chapter.t+"》；此处不声称两者存在语义关系。");});
        }
      });
      return {nodes,edges,hint:"从全书概览和实际知识点提取代表性主张。点击节点可展开同章知识；主张之间未核实的逻辑关系不会绘制。"};
    }
    if(mode==="network"){
      const links=[],stride=Math.max(1,Math.ceil(points.length/240)),sample=points.filter((_,i)=>i%stride===0);
      for(let i=0;i<sample.length;i++)for(let j=0;j<sample.length;j++){
        if(i===j)continue;const target=sample[j],name=norm(target.label);
        if(name.length<3||name===norm(sample[i].label))continue;
        const at=String(sample[i].desc||"").indexOf(target.label);
        if(at<0)continue;
        const excerpt=String(sample[i].desc).slice(Math.max(0,at-30),Math.min(String(sample[i].desc).length,at+target.label.length+45));
        links.push({from:sample[i],to:target,reason:"《"+sample[i].chapter.t+"》的知识点解释提及“"+target.label+"”："+excerpt});
      }
      const chosenLinks=links.slice(0,7),chosen=[];
      for(const link of chosenLinks)for(const p of [link.from,link.to])if(!chosen.some(n=>n.id===p.id)&&chosen.length<8)chosen.push(p);
      if(!chosen.length)points.slice(0,8).forEach(p=>chosen.push(p));
      const spots=[[45,50],[430,50],[815,50],[815,235],[815,420],[430,505],[45,420],[45,235]];
      chosen.forEach((p,i)=>add(p,...spots[i],{index:"书内概念",accent:["#b97865","#7b9b89","#8096b0","#b9996d"][i%4]}));
      chosenLinks.forEach(l=>{const a=nodes.find(n=>n.id===l.from.id),b=nodes.find(n=>n.id===l.to.id);if(a&&b)connect(a,b,"文本提及",l.reason,"mention");});
      return {nodes,edges,hint:edges.length?"仅将解释中明确提及另一概念的记录连线；点击线查看原文解释片段。关系类型尚待核验。":"现有拆解未记录可靠的概念间语义关系。显示书内概念供继续阅读，不绘制推测连线。"};
    }
    if(mode==="problem"){
      if(!question.trim())return {nodes:[],edges:[],hint:"请输入现实问题，再从书内资料寻找思考线索。",empty:true};
      const matches=matchingPoints(question,points,5);
      if(!matches.length)return {nodes:[],edges:[],hint:"没有找到与问题词语匹配的书内知识。",empty:true};
      const q=add({id:"question",type:"question",label:question,desc:"你的现实问题",book},35,250,{core:true});
      const spots=[[370,20],[370,145],[370,270],[370,395],[370,520]];
      matches.forEach((p,i)=>{const n=add(p,...spots[i],{index:"书内线索",accent:"#689bb8"});connect(q,n,"词语匹配","问题与该知识点共享词语：“"+p.hits.join("、")+"”。这只是检索线索，并非问题诊断。","candidate");});
      const hitNames=new Set(matches.map(n=>norm(n.label)));
      const methods=(book.methods||[]).filter(m=>(m.sourcePoints||[]).some(k=>hitNames.has(norm(k)))).slice(0,2);
      methods.forEach((m,i)=>{const n=add({id:"m:"+i,type:"method",label:m.name,desc:(m.scene||[]).join(" "),method:m,book},800,180+i*180,{accent:"#79a08a",index:"已记录方法"});const source=matches.find(p=>(m.sourcePoints||[]).some(k=>norm(k)===norm(p.label)));if(source)connect(nodes.find(x=>x.id===source.id),n,"方法来源","书内方法的 sourcePoints 字段明确指向该知识点。","source");});
      return {nodes,edges,hint:"问题检索只用已有拆解资料，不会自动调用 AI。连线说明了命中词语或结构化来源。"};
    }
    if(mode==="cross"){
      const others=(allBooks||[]).filter(b=>b?.id!==book.id);
      if(!others.length)return {nodes:[],edges:[],hint:"当前只有一本书。其他三种地图可照常使用。",noBooks:true};
      if(!question.trim())return {nodes:[],edges:[],hint:"输入一个主题，比较已导入书籍中有关的材料。",empty:true};
      const base=matchingPoints(question,points,2);
      if(!base.length)return {nodes:[],edges:[],hint:"本书没有找到该主题的材料，不生成跨书比较。",empty:true};
      const topicTerms=terms(question);
      const isStrong=n=>topicTerms.length<=1||n.hits.length>=2||norm(n.label).includes(norm(question));
      const otherHits=others.map(b=>({book:b,hits:matchingPoints(question,pointNodes(b),2).filter(isStrong)})).filter(x=>x.hits.length).slice(0,3);
      if(!otherHits.length)return {nodes:[],edges:[],hint:"其他已导入书籍没有找到该主题的材料。",noMatches:true};
      const q=add({id:"theme",type:"question",label:question,desc:"用户输入的比较主题",book},415,25,{core:true});
      base.forEach((p,i)=>{const n=add(p,70,220+i*180,{index:"《"+book.title+"》",accent:"#b9856b"});connect(q,n,"主题检索","本书命中词语：“"+p.hits.join("、")+"”。只表示检索结果。","candidate");});
      otherHits.forEach((item,i)=>{const p=item.hits[0];const n=add(p,790,135+i*175,{index:"《"+item.book.title+"》",accent:"#7d9b90"});connect(q,n,"主题检索","《"+item.book.title+"》命中词语：“"+p.hits.join("、")+"”。共同点、分歧和互补仍需核对。","candidate");});
      return {nodes,edges,hint:"这些是围绕同一主题检索出的不同书籍材料，不代表作者观点相同、相反或互补。点击节点逐条核对。"};
    }
    return {nodes,edges,hint:""};
  }
  function renderVisualBookV3(root,book,onOpenPoint,options={}) {
    if(!root || !book) return;
    root.__sbV3Dispose?.();
    ensureStyle();root.replaceChildren();
    let mode=options.initialState?.v3Mode || "whole", selected=null,query=options.initialState?.v3Question||"";
    let zoom=1,panX=0,panY=0,drag=null,dragged=false,graph={nodes:[],edges:[]},worldW=1000,worldH=680;
    const expanded=new Set(options.initialState?.v3Expanded||[]);
    const allBooks=(options.allBooks||[book]).filter(b=>b&&b.id);
    const top=element("section","sb-v3");
    root.appendChild(top);
    const head=element("header","sb-v3-head");head.appendChild(element("div","sb-v3-eyebrow","智库 / 图解全书 / V3"));
    head.appendChild(element("h2",null,book.title));
    head.appendChild(element("p",null,"阅读全书结构，探索书内知识，并尝试把知识连接到现实问题。内容始终以已导入的书籍资料为准。"));top.appendChild(head);
    const tabs=element("nav","sb-v3-tabs");tabs.setAttribute("aria-label","图解全书视图");top.appendChild(tabs);
    const help=element("div","sb-v3-help");top.appendChild(help);
    const toolbar=element("div","sb-v3-toolbar");top.appendChild(toolbar);
    const stage=element("div","sb-v3-stage");top.appendChild(stage);
    const canvas=element("div","sb-v3-canvas"), inspector=element("aside","sb-v3-inspector");inspector.setAttribute("aria-label","知识节点详情");
    inspector.hidden=true;stage.classList.add("is-closed");
    stage.append(canvas,inspector);
    const viewport=element("div","sb-v3-viewport"),svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 1080 700");svg.classList.add("sb-v3-lines");
    viewport.appendChild(svg);canvas.appendChild(viewport);
    const status=element("div","sb-v3-status","拖动画布 · 滚轮缩放 · 点击知识卡片查看详细内容");canvas.appendChild(status);
    const notify=()=>{ if(options.onStateChange) options.onStateChange({...options.initialState,v3Mode:mode,v3Question:query,v3Expanded:[...expanded]}); };
    function setTransform(){viewport.style.transform="translate("+panX+"px,"+panY+"px) scale("+zoom+")";}
    function fit(showAll=false){const w=canvas.clientWidth||780,h=canvas.clientHeight||690;const all=Math.min(1.12,Math.max(.28,Math.min((w-24)/worldW,(h-24)/worldH)));zoom=showAll?all:Math.max(.92,all);panX=(w-worldW*zoom)/2;panY=showAll||worldH*zoom<=h?(h-worldH*zoom)/2:18;setTransform();}
    function changeZoom(delta){const old=zoom;zoom=Math.max(.15,Math.min(2.2,zoom*delta));const w=canvas.clientWidth/2,h=canvas.clientHeight/2;panX=w-(w-panX)*zoom/old;panY=h-(h-panY)*zoom/old;setTransform();}
    function button(label,cb,cls="sb-v3-mini"){const b=element("button",cls,label);b.type="button";b.onclick=cb;return b;}
    function sub(label,txt){if(!txt)return;inspector.appendChild(element("span","sb-v3-label",label));inspector.appendChild(element("p",null,txt));}
    function action(label,cb,secondary=false){const b=button(label,cb,"sb-v3-action"+(secondary?" sb-v3-subaction":""));inspector.appendChild(b);}
    function renderInspector(node,edge){
      inspector.replaceChildren();
      const close=button("关闭详情",()=>{stage.classList.add("is-closed");inspector.hidden=true;renderToolbar();},"sb-v3-inspector-close");inspector.appendChild(close);
      if(edge){inspector.appendChild(element("span","sb-v3-label",edge.kind==="mention"?"书内文本关系":"结构或检索线索"));inspector.appendChild(element("h3",null,edge.label));sub("成立依据",edge.reason);if(edge.kind==="mention")sub("关系判断","仅确认一项知识的解释提到另一项；因果、对比等语义类型尚未核验。");return;}
      if(!node){inspector.appendChild(element("span","sb-v3-label","阅读指引"));inspector.appendChild(element("h3",null,"点击任意节点"));inspector.appendChild(element("p",null,"查看该节点的完整解释、章节摘要和原著依据。节点不是独立的摘要卡片，你可以从这里进入真实章节。"));sub("来源规则","有已核对的原文定位才提供“跳转原著”；未核对时不会虚构页码或引文。");return;}
      inspector.appendChild(element("span","sb-v3-label",node.index||({"group":"全书结构","point":"书内知识","book":"书籍总览","method":"实践方法","pair":"跨书关联","question":"现实问题"}[node.type]||"节点")));
      inspector.appendChild(element("h3",null,node.label));
      if(node.type==="book"){
        const ov=node.book?.overview||{};sub("这本书解决什么",ov.problem);sub("核心主张",ov.insight);sub("阅读能获得什么",ov.learn);if(!ov.problem&&!ov.insight&&!ov.learn)sub("资料状态","这本书尚未生成完整全书概览。");
        if(node.book?.id===book.id&&options.onOpenRead)action("阅读原著",()=>options.onOpenRead(0));
        if(node.book?.id===book.id&&options.onOpenChat)action("与本书对话",()=>options.onOpenChat(),true);
      }else if(node.type==="group"){
        sub("这一组内容的主线",node.desc);
        inspector.appendChild(element("span","sb-v3-label","包含章节"));
        (node.chapters||[]).forEach((c,i)=>{
          const ci=node.firstCi+i;const b=button((ci+1)+". "+c.t,()=>onOpenPoint(ci,0),"sb-v3-item");inspector.appendChild(b);
          sub("章节摘要",c.summary||"本章暂无详细摘要。");
        });
      }else if(node.type==="point"){
        sub("内容性质","根据已导入书籍的拆解资料整理；以下解释并非原著引文。");
        sub("核心解释",node.point?.d||node.desc||"暂无完整解释");if(node.point?.one && node.point.one!==node.point.d)sub("通俗理解",node.point.one);
        sub("所在章节",node.chapter?.t||"未记录章节");if(node.chapter?.summary)sub("章节论证背景",node.chapter.summary);
        const related=graph.edges.filter(e=>e.a===node.id||e.b===node.id).filter(e=>e.kind==="mention");
        if(related.length){inspector.appendChild(element("span","sb-v3-label","有据可查的文本联系"));related.forEach(e=>{const other=graph.nodes.find(n=>n.id===(e.a===node.id?e.b:e.a));const b=button(other?.label||"相关知识",()=>renderInspector(null,e),"sb-v3-item");inspector.appendChild(b);});}
        const ev=getSource(node.point,node.book);if(ev){
          sub("已核对原著摘录",ev.quote);if(options.onOpenSource&&node.book.id===book.id)action("定位到原著",()=>options.onOpenSource(ev.chapterIndex,ev.quote),true);
        }else inspector.appendChild(element("div","sb-v3-source","暂无已核对的原文定位：可以先打开对应知识点，不能把系统归纳当成原文引述。"));
        if(node.book.id===book.id){action("查看重点知识",()=>onOpenPoint(node.ci,node.pi));if(options.onOpenRead)action("阅读本章原著",()=>options.onOpenRead(node.ci),true);if(options.onOpenChat)action("与本书对话",()=>options.onOpenChat(),true);}
        else if(options.onOpenBookPoint)action("查看《"+node.book.title+"》的知识点",()=>options.onOpenBookPoint(node.book.id,node.ci,node.pi));
        else if(options.onOpenBook)action("打开《"+node.book.title+"》",()=>options.onOpenBook(node.book.id));
        if(node.mainline){action(expanded.has(node.id)?"收起同章知识":"展开同章知识",()=>{if(expanded.has(node.id))expanded.delete(node.id);else{expanded.clear();expanded.add(node.id);}notify();redraw();},true);}
      }else if(node.type==="pair"){
        sub("关联说明","两本书使用了同名概念，但并不自动说明两位作者持有相同或相反立场。");
        sub("《"+node.left.book.title+"》",node.left.desc);
        sub("《"+node.right.book.title+"》",node.right.desc);
        action("查看本书知识点",()=>onOpenPoint(node.left.ci,node.left.pi));
        if(options.onOpenBook)action("打开《"+node.right.book.title+"》",()=>options.onOpenBook(node.right.book.id),true);
      }else if(node.type==="chapter"){
        sub("章节摘要",node.chapter?.summary||"暂无章节摘要");action("查看本章重点知识",()=>onOpenPoint(node.ci,0));
      }else if(node.type==="method"){
        const m=node.method||{};sub("适用场景",(m.scene||[]).join("\n"));sub("实践步骤",(m.steps||[]).map((s,i)=>(i+1)+". "+s).join("\n"));sub("使用边界",m.boundary||"原资料未标注使用边界。");
        sub("内容标记","本内容来自已导入书籍的拆解方法。");
        if(options.onOpenMethods)action("查看实践应用",()=>options.onOpenMethods());
      }else if(node.type==="question"){sub("你提出的问题",query||"请在上方输入一个问题。");sub("匹配说明","根据知识点标题、解释和章节名称进行关键词匹配，不能代替深度语义分析。");}
    }
    const colors={book:"#b07757",group:"#bd8968",point:"#6f9dba",method:"#83a184",pair:"#a88ab9"};
    function draw(){
      graph=assemble(book,allBooks,mode,query,expanded);svg.replaceChildren();
      const available=canvas.clientWidth||780;
      if(!graph.nodes.length){worldW=Math.min(800,Math.max(320,available-20));worldH=390;}
      else if(available<650){
        worldW=340;worldH=graph.nodes.length*205+35;
        graph.nodes.forEach((n,i)=>{n.x=40;n.y=20+i*205;});
      }else if(available<960){
        worldW=available>=760?800:600;worldH=Math.ceil(graph.nodes.length/2)*210+35;
        const left=worldW===800?70:20,right=worldW===800?470:320;
        graph.nodes.forEach((n,i)=>{n.x=i%2?right:left;n.y=20+Math.floor(i/2)*210;});
      }else{
        worldW=1000;worldH=680;
        if(mode==="whole"&&expanded.size){
          worldH=Math.ceil(graph.nodes.length/3)*210+35;
          graph.nodes.forEach((n,i)=>{n.x=25+(i%3)*345;n.y=20+Math.floor(i/3)*210;});
        }else if(mode==="whole"){
          const slots=[[360,250],[25,35],[365,20],[715,35],[715,440],[365,455],[25,440]];
          graph.nodes.forEach((n,i)=>{[n.x,n.y]=slots[i]||[25+(i%3)*345,20+Math.floor(i/3)*210];});
        }else if(mode==="network"){
          const slots=[[25,25],[365,25],[715,25],[715,240],[715,455],[365,455],[25,455],[25,240]];
          graph.nodes.forEach((n,i)=>{[n.x,n.y]=slots[i]||[25+(i%3)*345,20+Math.floor(i/3)*210];});
        }else if(mode==="problem"){
          const matches=[[365,25],[715,25],[365,235],[715,235],[365,445]],methods=[[25,25],[25,445]];
          let pi=0,mi=0;graph.nodes.forEach(n=>{[n.x,n.y]=n.type==="question"?[25,235]:n.type==="method"?methods[mi++]:matches[pi++];});
        }else if(mode==="cross"){
          let bi=0,oi=0;graph.nodes.forEach(n=>{[n.x,n.y]=n.type==="question"?[360,25]:n.book?.id===book.id?[[25,235],[25,445]][bi++]:[[715,25],[715,235],[715,445]][oi++];});
        }
      }
      canvas.style.minHeight=(graph.nodes.length?(available>=960?Math.min(worldH+90,780):Math.min(worldH+20,720)):410)+"px";
      viewport.style.width=worldW+"px";viewport.style.height=worldH+"px";
      svg.style.width=worldW+"px";svg.style.height=worldH+"px";svg.setAttribute("viewBox",`0 0 ${worldW} ${worldH}`);
      [...viewport.querySelectorAll(".sb-v3-card")].forEach(n=>n.remove());
      const map=new Map(graph.nodes.map(n=>[n.id,n]));
      const cardMap=new Map();
      for(const node of graph.nodes){
        const cls="sb-v3-card"+(node.core?" is-core":"")+(node.type==="method"?" is-method":"")+(node.type==="pair"?" is-source":"");
        const card=button("",()=>{selected=node;inspector.hidden=false;stage.classList.remove("is-closed");renderInspector(node);const connected=new Set(graph.edges.filter(e=>e.a===node.id||e.b===node.id).flatMap(e=>[e.a,e.b]));for(const c of viewport.querySelectorAll(".sb-v3-card")){c.classList.toggle("is-selected",c.dataset.nodeId===node.id);c.classList.toggle("is-dim",mode==="network"&&connected.size>0&&!connected.has(c.dataset.nodeId));c.classList.toggle("is-neighbor",mode==="network"&&connected.has(c.dataset.nodeId));}},cls);
        card.dataset.nodeId=node.id;card.style.left=node.x+"px";card.style.top=node.y+"px";
        card.style.setProperty("--sb-v3-accent",node.accent||colors[node.type]||"#be8b6b");
        if(node.index)card.appendChild(element("span","sb-v3-index",node.index));
        card.appendChild(element("strong",null,short(node.label,34)));
        if(node.desc)card.appendChild(element("small",null,short(node.desc,node.core?48:67)));
        if(selected?.id===node.id)card.classList.add("is-selected");
        viewport.appendChild(card);
        cardMap.set(node.id,card);
      }
      for(const e of graph.edges){
        const a=map.get(e.a),b=map.get(e.b),aCard=cardMap.get(e.a),bCard=cardMap.get(e.b);
        if(!a||!b||!aCard||!bCard)continue;
        const aX=a.x+aCard.offsetWidth/2,aY=a.y+aCard.offsetHeight/2,bX=b.x+bCard.offsetWidth/2,bY=b.y+bCard.offsetHeight/2;
        const curve=document.createElementNS("http://www.w3.org/2000/svg","path");
        curve.setAttribute("d","M "+aX+" "+aY+" C "+(aX+bX)/2+" "+aY+", "+(aX+bX)/2+" "+bY+", "+bX+" "+bY);
        curve.setAttribute("fill","none");curve.setAttribute("stroke",e.kind==="mention"?"#ac7d62":"#c8b7a5");curve.setAttribute("stroke-width",e.kind==="mention"?"2.5":"1.7");curve.setAttribute("opacity",".8");
        curve.classList.add("sb-v3-edge");curve.style.pointerEvents="stroke";curve.setAttribute("role","button");curve.setAttribute("tabindex","0");curve.setAttribute("aria-label",e.label+"："+e.reason);
        curve.addEventListener("click",()=>{inspector.hidden=false;stage.classList.remove("is-closed");renderInspector(null,e);});curve.addEventListener("keydown",ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();curve.dispatchEvent(new Event("click"));}});svg.appendChild(curve);
      }
      if(graph.noBooks||graph.noMatches||graph.empty){
        const empty=element("div","sb-v3-empty");
        empty.appendChild(element("strong",null,graph.noBooks?"当前只有一本书":graph.noMatches?"其他书中暂无匹配材料":query?"暂未匹配到书内知识":"从一个主题或问题开始"));
        empty.appendChild(element("p",null,graph.hint));
        canvas.appendChild(empty);empty.style.position="absolute";empty.style.left="0";empty.style.right="0";empty.style.top="22%";
      }
      status.textContent=graph.hint;
      renderInspector(selected && graph.nodes.find(n=>n.id===selected.id)||null);
      requestAnimationFrame(()=>{if(root.isConnected)fit();});
    }
    function renderToolbar(draft){
      toolbar.replaceChildren();
      const inp=element("input");inp.type="search";inp.setAttribute("aria-label",mode==="problem"?"输入现实问题":mode==="cross"?"输入跨书比较主题":"搜索本书当前地图节点");
      inp.placeholder=mode==="problem"?"输入你想理解的现实问题":mode==="cross"?"输入共同主题":"查找地图中的节点";
      inp.value=draft??((mode==="problem"||mode==="cross")?query:"");
      const submit=()=>{
        if(mode==="problem"||mode==="cross"){query=inp.value.trim();selected=null;notify();redraw();}
        else{const target=graph.nodes.find(n=>(n.label+" "+n.desc).toLowerCase().includes(inp.value.trim().toLowerCase()));if(target&&inp.value.trim()){selected=target;inspector.hidden=false;stage.classList.remove("is-closed");renderInspector(target);for(const c of viewport.querySelectorAll(".sb-v3-card"))c.classList.toggle("is-selected",c.dataset.nodeId===target.id);requestAnimationFrame(()=>requestAnimationFrame(()=>{const current=graph.nodes.find(n=>n.id===target.id)||target;panX=canvas.clientWidth/2-(current.x+130)*zoom;panY=canvas.clientHeight/2-(current.y+80)*zoom;setTransform();}));}}
      };
      inp.addEventListener("keydown",e=>{if(e.key==="Enter")submit();});
      toolbar.appendChild(inp);toolbar.appendChild(button(mode==="problem"?"探索问题":mode==="cross"?"比较主题":"定位节点",submit));
      toolbar.appendChild(button("－",()=>changeZoom(.83)));toolbar.appendChild(button("＋",()=>changeZoom(1.2)));toolbar.appendChild(button("适配全图",()=>fit(true)));
      toolbar.appendChild(button(inspector.hidden?"展开详情":"关闭详情",()=>{inspector.hidden=!inspector.hidden;stage.classList.toggle("is-closed",inspector.hidden);renderToolbar();}));
    }
    function redraw(){
      [...canvas.querySelectorAll(".sb-v3-empty")].forEach(e=>e.remove());
      draw();renderToolbar();
    }
    const definitions=[["whole","全书思想地图"],["network","知识关系网络"],["problem","现实问题地图"],["cross","跨书思想地图"]];
    function renderTabs(){
      tabs.replaceChildren();
      for(const [id,label] of definitions){
        const b=button(label,()=>{mode=id;selected=null;notify();render();},""+(mode===id?"is-active":""));
        b.setAttribute("aria-pressed",String(mode===id));tabs.appendChild(b);
      }
      if(options.renderLegacy){
        const b=button(mode==="legacy"?"返回新版地图":"查看原版导图",()=>{mode=mode==="legacy"?"whole":"legacy";selected=null;notify();render();},"is-legacy");
        tabs.appendChild(b);
      }
    }
    function render(){
      renderTabs();
      if(mode==="legacy"){
        help.textContent="原来的图解全书保持可用，便于比较与回退。";
        toolbar.hidden=true;stage.replaceChildren();
        const legacy=element("div","sb-v3-legacy");legacy.style.width="100%";stage.appendChild(legacy);
        options.renderLegacy(legacy,book,onOpenPoint,options);
      }else{
        help.textContent=({"whole":"从全书概览与重点知识认识主要主张。展开节点继续看同章知识。","network":"仅展示拆解文字中能核对的概念提及；点击连线看理由。","problem":"输入现实问题，沿检索线索回到书内知识；不会自动调用 AI。","cross":"输入主题，对照已导入书籍中的相关材料；观点异同需要逐条核对。"}[mode]||"");
        toolbar.hidden=false;stage.replaceChildren(canvas,inspector);
        redraw();
      }
    }
    let lastW=0;
    const resizeObserver=typeof ResizeObserver!=="undefined"?new ResizeObserver(()=>{if(mode==="legacy")return;const w=canvas.clientWidth;if(w>100&&w!==lastW){lastW=w;const draft=toolbar.querySelector("input")?.value;draw();renderToolbar(draft);}}):null;
    if(resizeObserver)resizeObserver.observe(canvas);
    const removalObserver=new MutationObserver(()=>{if(!root.isConnected){resizeObserver?.disconnect();removalObserver.disconnect();}});
    if(root.parentNode)removalObserver.observe(root.parentNode,{childList:true});
    root.__sbV3Dispose=()=>{resizeObserver?.disconnect();removalObserver.disconnect();};
    canvas.addEventListener("wheel",e=>{e.preventDefault();changeZoom(e.deltaY>0?.88:1.13)},{passive:false});
    canvas.addEventListener("pointerdown",e=>{if(e.target.closest(".sb-v3-card"))return;drag={x:e.clientX,y:e.clientY,px:panX,py:panY,id:e.pointerId};dragged=false;canvas.setPointerCapture(e.pointerId);canvas.style.cursor="grabbing";});
    canvas.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)dragged=true;panX=drag.px+dx;panY=drag.py+dy;setTransform();});
    canvas.addEventListener("pointerup",e=>{if(!drag)return;drag=null;canvas.style.cursor="";if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(!dragged){selected=null;renderInspector(null);}});
    render();
  }
  if(typeof module!=="undefined"&&module.exports)module.exports={renderVisualBookV3,buildVisualBookGraph:assemble};
  global.SBRenderVisualBookV3=renderVisualBookV3;
})(typeof window!=="undefined"?window:globalThis);
