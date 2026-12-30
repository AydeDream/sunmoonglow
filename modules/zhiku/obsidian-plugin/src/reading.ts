import { setSafeHtml } from "../../../../src/utils/safe-dom";
import type { Book } from "./types";
import type { LearningEntry } from "./store";
import { READING_GUIDES } from "./reading-guides";
import { studyCaseSource, studyCaseText, studySourcePassage } from "./text-match";
import type { OriginalPassage } from "./text-match";
import { createMobileSwipePager, createUnifiedDropdown } from "../../../../src/utils/mobile-swipe-pager";

function rh(tag: string, cls?: string, text?: string): HTMLElement {
  const el=document.createElement(tag); if(cls)el.className=cls; if(text!=null)el.textContent=text; return el;
}
export function readingFold(title: string, body: HTMLElement, count?: number): HTMLElement {
  const details=rh("details","sb-reading-fold"); const head=rh("summary");
  head.appendChild(rh("span",undefined,title)); if(count!=null)head.appendChild(rh("small",undefined,String(count).padStart(2,"0"))); details.appendChild(head); const content=rh("div","sb-reading-fold-body"); content.appendChild(body); details.appendChild(content); return details;
}
export function readingItems(items: string[], md: (text:string)=>string): HTMLElement {
  const list=rh("div","sb-reading-items"); items.forEach((text,i)=>{const item=rh("div","sb-reading-item"); item.appendChild(rh("span","sb-reading-item-no",String(i+1).padStart(2,"0"))); const words=rh("div","sb-md sb-reading-item-text");setSafeHtml(words, md(text));item.appendChild(words);list.appendChild(item);}); return list;
}
const READING_PROFILES: Record<string,{title:string;intro:string;idea:string;routes:Array<[string,string,string]>}> = {
  psy20:{title:"看懂行为，也看懂行为背后的原因",intro:"为什么明知道要做，却总是拖延？为什么同一件事，有人淡定，有人紧张？从这些熟悉的困惑，进入心理学。",idea:"一个人的行为，同时受到想法、身体、经历和处境影响。先补齐线索，再下判断。",routes:[
    ["为什么别人这样做，我总是想不通？","基本归因错误","我们常把对方的行为归成性格，却忽略了他当时的处境。"],
    ["怎样学过以后，还能记得住？","短时记忆、工作记忆与组块","记住的东西没丢，只是缺一条能把它找回来的线索。"],
    ["面对压力，先解决问题还是先缓一缓？","应对与健康心理学","能改变的事去解决，改不了的先安顿好自己的感受。"],
  ]},
  devpsy:{title:"孩子不是缩小的大人",intro:"有些事情是孩子不愿做，有些是他还做不到。这本书帮你看见年龄、能力和成长环境之间的关系。",idea:"理解一个孩子，要同时看他发展到了哪里、经历过什么，以及身边的人怎样回应他。",routes:[
    ["孩子闹情绪，为什么讲道理没用？","情绪的社会化与调节","先看他的大脑能不能管住情绪，再谈该不该讲道理。"],
    ["怎样帮孩子，而不是一直替他做？","最近发展区与支架","给他刚好能完成的难度，再一点点把帮助撤走。"],
    ["一次没学会，就说明能力不行吗？","成就动机与能力观","孩子怎样解释这次失败，决定了他还敢不敢再试。"],
  ]},
};
// 与网页版同一套重点概念说明；其余概念仍直接展示拆书数据中的完整解释。
const STUDY_EXPLANATIONS: Record<string,{ci:number;paragraphs:string[]}> = {
  "b1792052460|被娇纵儿童的错误生活意义": {ci:5,paragraphs:[
    "阿德勒认为，被娇纵的儿童可能逐渐形成一种生活目标：自己应当占据最重要的位置，别人应当顺从自己，并满足自己的愿望。当这种期待被带入与他人的相处中，合作就容易变成争取特殊待遇的手段。",
    "书中描述了两种表现：有的人用讨好、迎合来获得支配别人的机会，有的人在得不到顺从时公开反叛，觉得自己遭到了亏待。虽然做法不同，背后的目标仍是让自己成为中心。理解这个概念，可以沿着“期待别人怎样对待我—得不到满足时怎样回应—这种回应怎样影响合作”这条线索，读懂作者对生活意义的分析。"
  ]},
  "b1792052460|惩罚为何无效": {ci:5,paragraphs:[
    "这里讨论的是书中被娇纵的孩子所形成的一种解释方式：当别人不再顺从自己时，他会觉得自己受了委屈，并把周围人的反应理解为敌意。在这种情况下，惩罚可能被他当成“别人都反对我”的新证据。",
    "阿德勒指出，如果孩子仍把生活理解为获得关注、优越地位和特殊待遇，那么惩罚并没有改变这一目标，反而可能加强他的对立感。这个观点帮助我们看见，行为、目标与对他人的判断是联系在一起的。阅读时要连着前后文理解：作者关注的是这一类行为模式中惩罚为何失效，不能据此推成所有教育情境中的统一结论。"
  ]},
  "b1792052460|被忽视儿童的处境": {ci:5,paragraphs:[
    "阿德勒认为，较少得到照顾与关心的儿童，可能缺乏对爱、信任和合作的切身经验。他在解释生活时，容易把环境中的困难看得很大，同时低估自己的应对能力，以及别人愿意提供的帮助。",
    "这种看法会影响他面对新问题的方式：过去受到冷淡，可能被理解为“别人始终不会关心我”；对他人的怀疑，又会伴随着对自己的不信任。书中据此强调，帮助儿童感受到可信赖的关系，并逐步把信任扩展到周围的人，是发展合作能力的重要条件。作者也说明，这里讨论的是照顾不足或某些方面受到忽视的处境，阅读时需要保留这一范围。"
  ]},
  "b1792052460|社会兴趣需要被启发": {ci:5,paragraphs:[
    "“社会兴趣”可以结合这一章对信任与合作的讨论来理解：一个人能够关心别人，感受到自己与他人的联系，并愿意参与共同生活。阿德勒认为，每个人都有对别人发生兴趣的能力，但这种能力需要在关系和经验中得到启发与练习。",
    "书中以早期照顾关系说明这个过程：儿童先体验到某个人值得信赖，再逐步把这种信任扩展到周围的环境。如果感情、兴趣与合作没有得到发展，他就较难对同伴形成友好之感。因此，阅读这一概念时，可以关注三个相连的环节：有没有获得关心的经验，能否信任他人，以及是否有机会与人合作。"
  ]},
  "b1792052460|童年记忆的重要价值": {ci:6,paragraphs:[
    "在阿德勒的分析中，早期记忆能帮助我们理解一个人怎样看待自己与环境。一个人记住什么、如何讲述这段经历，可能透露出他期待从生活中得到什么、希望躲开什么，以及他觉得怎样才能获得安全。",
    "书中提出两个理由：最早的记忆包含一个人对自身和环境的基本估计，也构成了他为自己讲述生活的主观起点。它可能呈现出脆弱与安全、害怕的处境与追求的目标之间的联系。作者因此重视记忆被赋予的意义，以及这种解释对现在和未来生活的影响。理解这一点，需要把回忆中的事情、讲述者的感受和当前生活态度放在一起看，避免仅凭一个片段仓促下结论。"
  ]}
};
export function renderReadingOverview(root: HTMLElement, book: Book, open: (ci:number,pi:number)=>void, md:(text:string)=>string): void {
  const profile=READING_PROFILES[book.id]; const page=rh("section","sb-reading-overview"); root.appendChild(page);
  const lead=rh("div","sb-reading-overview-lead"); lead.appendChild(rh("h3",undefined,profile?.title||book.title));
  lead.appendChild(rh("p",undefined,(profile?.intro||book.overview?.problem||"先找一个你感兴趣的问题，再进入对应的概念。").replace(/\*\*|__/g, ""))); page.appendChild(lead);
  const points=book.chapters.flatMap((c,ci)=>(c.pts||[]).map((p,pi)=>({ci,pi,k:p.k})));
  const routes=profile?.routes||points.slice(0,3).map(p=>[`「${p.k}」是什么意思？`,p.k,"看解释和示例，继续了解这一章。"] as [string,string,string]);
  const heading=rh("div","sb-reading-route-head");heading.appendChild(rh("h4",undefined,"从你关心的问题开始"));const start=rh("button","sb-btn-ghost","从第一章开始") as HTMLButtonElement; start.disabled=!book.chapters.length;start.onclick=()=>open(0,0); heading.appendChild(start);page.appendChild(heading);
  const grid=rh("div","sb-reading-routes"); routes.forEach(([q,key,desc],i)=>{const target=points.find(p=>p.k===key);if(!target)return; const button=rh("button","sb-reading-route") as HTMLButtonElement; button.appendChild(rh("span","sb-reading-kicker",String(i+1).padStart(2,"0"))); button.appendChild(rh("h4",undefined,q));button.appendChild(rh("p",undefined,desc));button.appendChild(rh("span","sb-reading-route-link",`${book.chapters[target.ci].t} · 去看看`));button.onclick=()=>open(target.ci,target.pi);grid.appendChild(button);});page.appendChild(grid);
  const insight=profile?.idea||book.overview?.insight?.split(/[。；]/)[0];if(insight){const idea=rh("div","sb-reading-book-idea");idea.appendChild(rh("span","sb-reading-kicker","先带走一个看问题的角度"));const text=rh("p");setSafeHtml(text, md(insight));idea.appendChild(text);page.appendChild(idea);}
  const overview=rh("div","sb-reading-overview-original");
  ([['解决什么问题',book.overview?.problem],['核心观点',book.overview?.insight],['你能带走什么',book.overview?.learn]] as Array<[string,string|undefined]>).forEach(([label,text])=>{
    if(!text)return;
    const card=rh("section","sb-reading-overview-item");
    card.appendChild(rh("span","sb-reading-overview-no",String(overview.childElementCount+1).padStart(2,"0")));
    card.appendChild(rh("h5",undefined,label));
    const body=rh("div","sb-md");
    const MAX=110;
    const clipped=text.length>MAX;
    setSafeHtml(body, md(clipped?text.slice(0,MAX).trim()+"…":text));
    card.appendChild(body);
    if(clipped){
      const more=rh("button","sb-btn-ghost sb-ov-more","展开全文") as HTMLButtonElement;
      more.onclick=()=>{
        const openNow=card.classList.toggle("open");
        setSafeHtml(body, md(openNow?text:text.slice(0,MAX).trim()+"…"));
        more.textContent=openNow?"收起":"展开全文";
      };
      card.appendChild(more);
    }
    overview.appendChild(card);
  });
  if(overview.childElementCount){
    const oh=rh("div","sb-reading-overview-title");
    oh.appendChild(rh("span","sb-reading-kicker","三分钟看懂这本书"));
    oh.appendChild(rh("h4",undefined,"它解决什么、怎么看、能学到什么"));
    page.appendChild(oh);
    page.appendChild(overview);
  }
}
interface ReadingActions {
  select: (pi:number)=>void; prevChapter?: ()=>void; nextChapter: ()=>void; overview:()=>void; firstChapter?: boolean; lastChapter: boolean;
  records: Record<string,LearningEntry>; save: (key:string,entry:LearningEntry)=>Promise<void>; md:(text:string)=>string;
  jumpToSource?: (ci: number, k?: string) => void;
  saveExcerpt?: (ci:number, pi:number, quote:string)=>void;
  writeNote?: (ci:number, pi:number, quote:string, rect:DOMRect)=>void;
  marks?: Array<{id:string;bookId:string;ci:number;pi?:number;quote:string;note?:string;excerpt?:boolean;ts?:number;origin?:"learning"}>;
  openMark?: (mark:{id:string;bookId:string;ci:number;pi?:number;quote:string;note?:string;excerpt?:boolean;origin?:"learning";ts?:number}, ev:MouseEvent)=>void;
  refresh?: ()=>void;
  /** 「你的问题」：只在还停在这个知识点上时才显示（questionAt 形如 bookId:ci:pi） */
  question?: string;
  questionAt?: string;
  /** 原书正文段落（用于「结合原文理解」）；没有原文的书写不传即可 */
  loadOriginals?: () => Promise<OriginalPassage[]>;
}
let studySelectionToolbar: HTMLElement | null = null;
let studySelectionDismissBound = false;
function bindStudySelection(textElement: HTMLElement, ci: number, getPi: () => number, actions: ReadingActions): void {
  const hide = () => { studySelectionToolbar?.remove(); studySelectionToolbar = null; };
  const show = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) { hide(); return; }
    const range = selection.getRangeAt(0);
    if (!textElement.contains(range.commonAncestorContainer)) return;
    const quote = selection.toString().replace(/\s+/g, " ").trim();
    if (quote.length < 2 || quote.length > 500) { hide(); return; }
    hide();
    const rect = range.getBoundingClientRect();
    const bar = rh("div", "sb-hlbar");
    const excerpt = rh("button", "sb-excerpt-action") as HTMLButtonElement;
    setSafeHtml(excerpt, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 11 7-7 5 5-7 7-5-5Zm0 0-3 3 5 5 3-3M6 14l-2 6 6-2M3 22h9"/></svg><span>收藏摘录</span>');
    const note = rh("button", "sb-note-action") as HTMLButtonElement;
    setSafeHtml(note, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l5-1L20 8a2.1 2.1 0 0 0-5-5L4 14l-1 7Z"/></svg><span>写笔记</span>');
    [excerpt, note].forEach(button => button.addEventListener("pointerdown", event => event.preventDefault()));
    excerpt.onclick = () => { actions.saveExcerpt?.(ci, getPi(), quote); hide(); window.getSelection()?.removeAllRanges(); actions.refresh?.(); };
    note.onclick = () => { actions.writeNote?.(ci, getPi(), quote, rect); hide(); };
    bar.append(excerpt, note); document.body.appendChild(bar); studySelectionToolbar = bar;
    const left = Math.max(8, Math.min(rect.left + rect.width / 2 - bar.offsetWidth / 2, window.innerWidth - bar.offsetWidth - 8));
    let top = rect.bottom + 6;
    if (top + bar.offsetHeight > window.innerHeight - 8) top = Math.max(8, rect.top - bar.offsetHeight - 6);
    bar.style.left = `${left}px`; bar.style.top = `${top}px`;
  };
  textElement.addEventListener("pointerup", () => requestAnimationFrame(show));
  textElement.addEventListener("keyup", () => requestAnimationFrame(show));
  if (!studySelectionDismissBound) {
    document.addEventListener("pointerdown", event => {
      if (!(event.target as HTMLElement | null)?.closest?.(".sb-hlbar")) hide();
    });
    studySelectionDismissBound = true;
  }
}
function applyStudyMarks(root: HTMLElement, marks: ReadingActions["marks"], openMark?: ReadingActions["openMark"]): void {
  if (!marks?.length || !openMark) return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){
    const parent=node.parentElement;
    return parent && !parent.closest("mark,button,small,script,style") && node.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
  }});
  const nodes:Text[]=[];while(walker.nextNode())nodes.push(walker.currentNode as Text);
  nodes.forEach(node=>{
    const text=node.data;
    const ranges=marks.flatMap(mark=>{if(!mark.quote)return[];const found:Array<{start:number;end:number;mark:NonNullable<typeof marks>[number]}>=[];let at=text.indexOf(mark.quote);while(at>=0){found.push({start:at,end:at+mark.quote.length,mark});at=text.indexOf(mark.quote,at+mark.quote.length);}return found;});
    if(!ranges.length)return;
    const cuts=Array.from(new Set(ranges.flatMap(range=>[range.start,range.end]))).sort((a,b)=>a-b),fragment=document.createDocumentFragment();
    for(let i=0;i<cuts.length-1;i++){
      const start=cuts[i],end=cuts[i+1];if(start>text.length||end<=start)continue;
      const group=ranges.filter(range=>range.start<=start&&range.end>=end).map(range=>range.mark).sort((a,b)=>Number(!!b.note)-Number(!!a.note)||(b.ts||0)-(a.ts||0));
      if(!group.length){fragment.appendChild(document.createTextNode(text.slice(start,end)));continue;}
      const primary=group[0],mark={...primary,note:group.find(item=>item.note)?.note||"",excerpt:group.some(item=>item.excerpt===true||!item.note)};
      const el=document.createElement("mark");el.className="sb-hl"+(mark.note?" noted":"")+(mark.excerpt?" excerpted":"");el.textContent=text.slice(start,end);
      el.title=mark.note?"笔记："+mark.note:"已收藏摘录 · 点击查看或写笔记";el.onclick=ev=>{ev.stopPropagation();openMark(mark,ev);};fragment.appendChild(el);
    }
    const first=cuts[0],last=cuts[cuts.length-1],before=document.createTextNode(text.slice(0,first)),after=document.createTextNode(text.slice(last)),parent=node.parentNode;
    if(parent){if(before.data)parent.insertBefore(before,node);parent.insertBefore(fragment,node);if(after.data)parent.insertBefore(after,node);parent.removeChild(node);}
  });
}
/** 没有手工辅助句 / one 字段时，用说明的第一句兜底，保证每张卡都有重点 */
function firstSentence(txt: string): string {
  const t = String(txt || "").replace(/\s+/g, " ").trim();
  if (!t) return "";
  const m = t.match(/^(.{8,60}?)[。！？；]/);
  if (m) return m[1] + "。";
  return t.length > 46 ? t.slice(0, 46) + "…" : t;
}

export function renderReadingConcepts(book: Book, ci:number, selected:number, actions:ReadingActions, chapterSummary=""): HTMLElement {
  const chapter=book.chapters[ci], points=chapter.pts||[]; const page=rh("section","sb-reading-concepts");
  if(!points.length){page.appendChild(rh("p",undefined,"这一章还没有概念说明，可以先看下面的章节内容。"));return page;}
  let activePi=Math.min(Math.max(selected,0),points.length-1);
  if(chapterSummary){const summary=rh("div","sb-ch-summary",chapterSummary);if(actions.saveExcerpt&&actions.writeNote)bindStudySelection(summary,ci,()=>activePi,actions);applyStudyMarks(summary,actions.marks?.filter(mark=>mark.origin==="learning"&&mark.ci===ci),actions.openMark);page.appendChild(summary);}
  const choices=rh("div","sb-reading-selector"); const buttons:HTMLButtonElement[]=[];
  const syncChoiceButtons = (pi: number) => {
    activePi = pi;
    actions.select(pi);
    buttons.forEach((b, i) => {
      b.classList.toggle("active", i === pi);
      b.setAttribute("aria-pressed", String(i === pi));
    });
    const activeBtn = buttons[pi];
    if (activeBtn && document.body.classList.contains("sb-phone-mode")) {
      activeBtn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  };

  let explainVersion = 0;
  const populateConceptCard = (card: HTMLElement, pi: number, goToPi: (idx: number) => void, versionToken: number) => {
    card.replaceChildren();
    const p=points[pi]; const key=`${book.id}:${ci}:${pi}`;
    card.appendChild(rh("div","sb-reading-card-meta",`正在学习 · 知识点 ${String(pi+1).padStart(2,"0")} / ${String(points.length).padStart(2,"0")}`));card.appendChild(rh("h4",undefined,p.k));
    const askQ=(actions.question&&actions.questionAt===key)?actions.question:"";
    if(askQ){const context=rh("div","sb-reading-context");context.appendChild(rh("span","sb-reading-context-label","你的问题"));context.appendChild(rh("span",undefined,askQ));card.appendChild(context);}
    const expanded=STUDY_EXPLANATIONS[book.id+"|"+p.k];const sourceCi=expanded?.ci??ci;
    const fullRaw=expanded?expanded.paragraphs.join("\n\n"):(p.d||"");
    const original=rh("div","sb-md");setSafeHtml(original, actions.md(fullRaw||"暂无更多说明。"));original.appendChild(rh("small","sb-reading-source",`《${book.title}》 · ${book.chapters[sourceCi]?.t||chapter.t} · 拆书笔记`));
    if(actions.jumpToSource){const jump=rh("button","sb-btn-ghost sb-jump-src","在原书中查看") as HTMLButtonElement;jump.onclick=()=>actions.jumpToSource!(sourceCi,p.d||p.k);original.appendChild(jump);}
    if(actions.saveExcerpt&&actions.writeNote){
      bindStudySelection(original, ci, ()=>pi, actions);
    }
    applyStudyMarks(original,actions.marks?.filter(mark=>mark.origin==="learning"&&mark.ci===ci&&mark.pi===pi),actions.openMark);
    const originalSection=rh("section","sb-reading-original");originalSection.appendChild(rh("div","sb-reading-original-title","完整概念说明"));originalSection.appendChild(original);card.appendChild(originalSection);
    if(!expanded&&actions.loadOriginals){
      actions.loadOriginals().then(originals=>{
        if((versionToken >= 0 && versionToken !== explainVersion) || !originalSection.isConnected)return;
        const source=studyCaseSource(p.d||p.k,originals);
        if(!source)return;
        const text=studySourcePassage(p,source);
        if(!text||studyCaseText(text)===studyCaseText(p.d))return;
        const context=rh("div","sb-study-source-context");
        context.appendChild(rh("h5",null,"结合原文理解"));
        const bq=rh("blockquote",null,text);
        context.appendChild(bq);
        context.appendChild(rh("small","sb-reading-source",`《${book.title}》 · ${source.title} · 原书原文`));
        if(actions.jumpToSource){const jump=rh("button","sb-btn-ghost sb-jump-src","在原书中查看") as HTMLButtonElement;jump.onclick=()=>actions.jumpToSource!(source.ci,text);context.appendChild(jump);}
        if(actions.saveExcerpt&&actions.writeNote){
          bindStudySelection(context, ci, ()=>pi, actions);
        }
        applyStudyMarks(bq,actions.marks?.filter(mark=>mark.origin==="learning"&&mark.ci===ci&&mark.pi===pi),actions.openMark);
        originalSection.appendChild(context);
      }).catch(()=>{});
    }
    const navigation=rh("div","sb-reading-navigation");
    const isFirstPoint=pi===0;
    const hidePrev=isFirstPoint&&Boolean(actions.firstChapter);
    if(!hidePrev){
      const prev=rh("button","sb-btn-ghost sb-reading-prev",isFirstPoint?"上一章":"上一个概念") as HTMLButtonElement;
      prev.disabled=isFirstPoint?!actions.prevChapter:false;
      prev.onclick=()=>{if(pi>0)goToPi(pi-1);else if(actions.prevChapter)actions.prevChapter();};
      navigation.appendChild(prev);
    }
    const next=rh("button","sb-btn-primary",pi<points.length-1?"下一个概念":actions.lastChapter?"回到全书总览":"继续下一章") as HTMLButtonElement;
    next.onclick=()=>{if(pi<points.length-1)goToPi(pi+1);else if(actions.lastChapter)actions.overview();else actions.nextChapter();};navigation.appendChild(next);card.appendChild(navigation);
    const progress=rh("div","sb-ch-point-progress");progress.appendChild(rh("span",undefined,`本章位置 · 知识点 ${String(pi+1).padStart(2,"0")} / ${String(points.length).padStart(2,"0")}`));const track=rh("div","sb-ch-point-track");const fill=rh("span");fill.style.width=`${Math.round((pi+1)/points.length*100)}%`;track.appendChild(fill);progress.appendChild(track);card.appendChild(progress);
  };

  if (document.body.classList.contains("sb-phone-mode") && points.length > 1) {
    let pagerCtrl: { goTo: (idx: number, smooth?: boolean) => void } | null = null;
    const slides = points.map((_, idx) => {
      const card = rh("div", "sb-reading-card sb-study-detail");
      populateConceptCard(card, idx, (target) => pagerCtrl?.goTo(target, true), -1);
      return card;
    });
    const pager = createMobileSwipePager({
      slides,
      initialIndex: activePi,
      showDots: true,
      className: "sb-concepts-swipe-pager",
      onIndexChange: (idx) => syncChoiceButtons(idx),
    });
    pagerCtrl = pager.controller;
    points.forEach((p, i) => {
      const button = rh("button", "sb-reading-choice") as HTMLButtonElement;
      button.appendChild(rh("small", undefined, String(i + 1).padStart(2, "0")));
      button.appendChild(rh("span", undefined, p.k));
      button.onclick = () => pager.controller.goTo(i, true);
      buttons.push(button);
      choices.appendChild(button);
    });
    page.append(choices, pager.element);
    syncChoiceButtons(activePi);
    return page;
  }

  const detail=rh("div","sb-reading-card sb-study-detail");
  const show=(pi:number, scroll=false)=>{
    const version=++explainVersion;
    syncChoiceButtons(pi);
    populateConceptCard(detail, pi, (target) => show(target, false), version);
    if(scroll){
      const head=detail.closest(".sb-content")?.querySelector(".sb-book-study-head") as HTMLElement|null;
      const pad=(head?head.getBoundingClientRect().height:0)+14;
      let scroller:HTMLElement|null=detail.parentElement;
      while(scroller&&scroller!==document.body){
        const cs=getComputedStyle(scroller);
        if((cs.overflowY==="auto"||cs.overflowY==="scroll")&&scroller.scrollHeight>scroller.clientHeight+2)break;
        scroller=scroller.parentElement;
      }
      if(scroller&&scroller!==document.body){
        const top=detail.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop-pad;
        scroller.scrollTo({top:Math.max(0,top),behavior:"smooth"});
      }else{
        detail.scrollIntoView({block:"start",behavior:"smooth"});
      }
    }
  };
  points.forEach((p,i)=>{const button=rh("button","sb-reading-choice") as HTMLButtonElement;button.appendChild(rh("small",undefined,String(i+1).padStart(2,"0")));button.appendChild(rh("span",undefined,p.k));button.onclick=()=>show(i,false);buttons.push(button);choices.appendChild(button);});page.append(choices,detail);show(activePi);return page;
}

export function readingChapterSelect(book:Book, ci:number, select:(ci:number)=>void): HTMLElement {
  if (document.body.classList.contains("sb-phone-mode")) {
    return createUnifiedDropdown({
      label: "选择章节",
      items: book.chapters.map((c, i) => ({
        value: String(i),
        label: `${String(i + 1).padStart(2, "0")} · ${c.t}`,
      })),
      selectedValue: String(ci),
      className: "sb-reading-chapter-picker-custom",
      onSelect: (val) => select(Number(val)),
    });
  }
  const box=rh("label","sb-reading-chapter-picker");box.appendChild(rh("span",undefined,"选择章节"));
  const picker=rh("select") as HTMLSelectElement;picker.setAttribute("aria-label","选择章节");
  book.chapters.forEach((c,i)=>{const option=document.createElement("option");option.value=String(i);option.textContent=String(i+1).padStart(2,"0")+" · "+c.t;option.selected=i===ci;picker.appendChild(option);});
  picker.onchange=()=>select(Number(picker.value));box.appendChild(picker);return box;
}
