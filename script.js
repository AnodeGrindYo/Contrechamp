(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const state = { books: [], categories: [], profiles: [], recognition: [], sources: [], editorial: {}, search: "", category: "", level: "", format: "", kind: "" };
  const list = $("#book-list"), empty = $("#empty-state");
  const sourceMap = new Map(), profileMap = new Map(), recognitionMap = new Map();
  const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("fr").replace(/[’']/g," ").replace(/[^a-z0-9]+/g," ").trim();
  function make(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }
  function sourceLink(id) {
    const source = sourceMap.get(id);
    if (!source) return null;
    const a = make("a","source-link",`${source.institution || "Source"} — ${source.title || id} ↗`);
    a.href = source.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }
  function addSourceList(container, ids) {
    const valid = [...new Set(ids || [])].map(sourceLink).filter(Boolean);
    if (!valid.length) return;
    const wrap = make("div","source-list");
    valid.forEach(a => wrap.append(a));
    container.append(wrap);
  }
  function populateFilters(data) {
    data.categories.forEach((c,i) => {
      const option = new Option(c.name,c.name); $("#category-filter").add(option);
      const item = make("button","category-item");
      item.type = "button";
      const left = make("span");
      left.append(make("span","category-index",`THÈME ${String(i+1).padStart(2,"0")}`));
      left.append(make("span","category-name",c.name));
      item.append(left,make("span","category-count",`${c.bookIds.length} LIVRES`));
      item.addEventListener("click",() => {
        state.category = state.category === c.name ? "" : c.name;
        $("#category-filter").value = state.category; render();
        $("#catalogue").scrollIntoView({behavior:"smooth"});
      });
      $("#category-grid").append(item);
    });
    data.levels.forEach(level => $("#level-filter").add(new Option(level,level)));
    const kinds = [...new Set(data.recognition.map(r=>r.classification))].sort((a,b)=>labelForKind(a).localeCompare(labelForKind(b),"fr"));
    kinds.forEach(kind => $("#recognition-filter").add(new Option(labelForKind(kind),kind)));
  }
  function labelForKind(kind) {
    const found = state.recognition.find(r=>r.classification===kind);
    return found?.label || kind.replaceAll("_"," ");
  }
  function updateActiveCategory() {
    const el=$("#active-category");
    el.hidden=!state.category;
    el.textContent=state.category?`CATÉGORIE SÉLECTIONNÉE / ${state.category} ×`:"";
    el.onclick=state.category?()=>{state.category="";$("#category-filter").value="";render();}:null;
    if(state.category){el.tabIndex=0;el.role="button";el.setAttribute("aria-label","Retirer le filtre de catégorie");}
    document.querySelectorAll(".category-item").forEach((item,i)=>item.classList.toggle("active",state.categories[i]?.name===state.category));
  }
  function appendDetailSection(parent,title,body) {
    const section=make("section","detail-section");
    section.append(make("h4","detail-heading",title));
    if(body) section.append(body);
    parent.append(section);
    return section;
  }
  function renderDetails(book, target) {
    target.replaceChildren();
    target.append(make("p","book-description-full",book.description || "Aucune description disponible."));
    const profileIds=book.authorProfileIds || [];
    const profiles=profileIds.map(id=>profileMap.get(id)).filter(Boolean);
    if(profiles.length){
      const section=appendDetailSection(target,"Profil(s) de l’auteur");
      profiles.forEach(p=>{
        const card=make("div","profile-card");
        card.append(make("h4","profile-name",p.name),make("p","profile-field",p.field || ""));
        card.append(make("p","profile-status",p.documentedStatus || ""));
        if(p.recognizedContribution) card.append(make("p","profile-contribution",p.recognizedContribution));
        addSourceList(card,p.sources);
        section.append(card);
      });
    }
    const rec=recognitionMap.get(book.recognitionId);
    if(rec){
      const section=appendDetailSection(target,"Nature et reconnaissance de l’ouvrage");
      section.append(make("p","recognition-label",rec.label || rec.classification));
      if(rec.basis) section.append(make("p","recognition-basis",rec.basis));
      if(rec.assessment) section.append(make("p","recognition-assessment",rec.assessment));
      if(rec.recognitionEvidence?.length){
        const evidence=make("ul","evidence-list");
        rec.recognitionEvidence.forEach(ev=>{
          const li=make("li");
          li.append(make("strong","",`${(ev.type||"Élément").replaceAll("_"," ")} : `),document.createTextNode(ev.detail || ""));
          const link=sourceLink(ev.sourceId); if(link) li.append(document.createTextNode(" "),link);
          evidence.append(li);
        });
        section.append(evidence);
      }
      addSourceList(section,rec.titleSpecificSources);
    }
  }
  function render() {
    const q=normalize(state.search);
    const results=state.books.filter(b=>{
      const rec=recognitionMap.get(b.recognitionId);
      const profiles=(b.authorProfileIds||[]).map(id=>profileMap.get(id)).filter(Boolean);
      const haystack=normalize([b.title,b.author,b.description,rec?.label,rec?.basis,rec?.assessment,...profiles.flatMap(p=>[p.name,p.field,p.documentedStatus,p.recognizedContribution])].join(" "));
      return (!q||haystack.includes(q)) &&
        (!state.category||(b.categories||[]).includes(state.category)) &&
        (!state.level||b.level===state.level) &&
        (!state.format||b.format===state.format) &&
        (!state.kind||rec?.classification===state.kind);
    });
    list.replaceChildren();
    results.forEach(book=>{
      const article=make("article","book");
      article.append(make("span","book-number",String(book.id).padStart(2,"0")));
      const main=make("div","book-main");
      main.append(make("h3","book-title",book.title));
      if(book.author) main.append(make("p","book-author",book.author));
      const meta=make("div","book-meta");
      meta.append(make("span","tag",book.format),make("span","tag level",book.level));
      (book.categories||[]).forEach(c=>meta.append(make("span","tag",c)));
      const rec=recognitionMap.get(book.recognitionId);
      if(rec) meta.append(make("span","tag recognition-tag",rec.label||rec.classification));
      main.append(meta);
      const details=make("div","book-details"); details.hidden=true;
      renderDetails(book,details); main.append(details);
      const actions=make("div","book-actions");
      const toggle=make("button","details-toggle","Dossier +");
      toggle.type="button";toggle.setAttribute("aria-expanded","false");
      toggle.addEventListener("click",()=>{
        details.hidden=!details.hidden;
        toggle.textContent=details.hidden?"Dossier +":"Réduire −";
        toggle.setAttribute("aria-expanded",String(!details.hidden));
      });
      const link=make("a","download");
      link.href=book.file;link.download=book.originalFile;
      link.setAttribute("aria-label",`Télécharger ${book.title} (${book.format})`);
      link.append(make("span","","↓"),document.createTextNode("Télécharger"));
      actions.append(toggle,link);article.append(main,actions);list.append(article);
    });
    $("#result-count").textContent=`${results.length} ouvrage${results.length!==1?"s":""}`;
    $("#filter-count").textContent=[state.category,state.level,state.format,state.kind].filter(Boolean).length;
    empty.hidden=results.length!==0;list.hidden=results.length===0;updateActiveCategory();
  }
  function reset(){
    state.search=state.category=state.level=state.format=state.kind="";
    $("#search").value=$("#category-filter").value=$("#level-filter").value=$("#format-filter").value=$("#recognition-filter").value="";
    render();
  }
  function renderMethod(data){
    // const grid=$("#method-grid"), method=data.editorialMethod||{};
    // const principles=method.authorityPrinciples||[];
    // const types=method.recognitionTypes||{};
    // const a=make("article","method-card");
    // a.append(make("h3","","Autorité des auteurs"));
    // const ul=make("ul");principles.forEach(p=>ul.append(make("li","",p)));a.append(ul);
    // const b=make("article","method-card");
    // b.append(make("h3","","Types de reconnaissance"));
    // const ul2=make("ul");Object.entries(types).forEach(([k,v])=>ul2.append(make("li","",`${v} (${k.replaceAll("_"," ")})`)));b.append(ul2);
    // const c=make("article","method-card");
    // c.append(make("h3","","Politique documentaire"));
    // c.append(make("p","",method.sourcePolicy||"Les sources sont rattachées à ce qu’elles documentent."));
    // c.append(make("p","",method.recognitionEvidenceRule||"La reconnaissance d’un ouvrage est évaluée séparément de la biographie de son auteur."));
    // grid.append(a,b,c);
    // const audit=data.auditReport||{};
    // const summary=$("#audit-summary");
    // summary.append(make("h3","","État documentaire du catalogue"));
    // const stats=make("div","audit-stats");
    // [[data.books.length,"ouvrages"],[data.authorityProfiles.length,"profils d’auteurs"],[data.recognition.length,"notices de reconnaissance"],[data.sources.length,"sources"]].forEach(([n,l])=>{
    //   const item=make("div","audit-stat");item.append(make("strong","",String(n)),make("span","",l));stats.append(item);
    // });
    // summary.append(stats);
    // if(audit.validation) summary.append(make("p","audit-validation",audit.validation));
    // if(audit.itemsToCheckAgainstOriginalFiles?.length){
    //   const notes=make("ul","audit-notes");audit.itemsToCheckAgainstOriginalFiles.forEach(x=>notes.append(make("li","",x)));summary.append(notes);
    // }
  }
  async function init(){
    try{
      const response=await fetch("data/books.json");
      if(!response.ok) throw new Error(`Catalogue inaccessible (${response.status})`);
      const data=await response.json();
      state.books=data.books||[];state.categories=data.categories||[];state.profiles=data.authorityProfiles||[];state.recognition=data.recognition||[];state.sources=data.sources||[];state.editorial=data.editorialMethod||{};
      state.sources.forEach(s=>sourceMap.set(s.id,s));state.profiles.forEach(p=>profileMap.set(p.id,p));state.recognition.forEach(r=>recognitionMap.set(r.id,r));
      $("#total-count").textContent=state.books.length;
      populateFilters(data);renderMethod(data);render();
      $("#search").addEventListener("input",e=>{state.search=e.target.value;render();});
      $("#category-filter").addEventListener("change",e=>{state.category=e.target.value;render();});
      $("#level-filter").addEventListener("change",e=>{state.level=e.target.value;render();});
      $("#format-filter").addEventListener("change",e=>{state.format=e.target.value;render();});
      $("#recognition-filter").addEventListener("change",e=>{state.kind=e.target.value;render();});
      $("#reset").addEventListener("click",reset);$("#empty-reset").addEventListener("click",reset);
      $("#filter-toggle").addEventListener("click",()=>{
        const open=$("#filters").classList.toggle("open");
        $("#filter-toggle").setAttribute("aria-expanded",String(open));
        $("#filter-toggle").lastElementChild.textContent=open?"−":"＋";
      });
      document.addEventListener("keydown",e=>{
        if(e.key==="/"&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName)){e.preventDefault();$("#search").focus();}
        if(e.key==="Escape"&&document.activeElement===$("#search")){$("#search").value="";state.search="";render();}
      });
    }catch(error){
      list.replaceChildren(make("p","book-description",`Impossible de charger le catalogue : ${error.message}. Vérifiez que le dossier data/ est présent.`));
      $("#result-count").textContent="Erreur de chargement";
    }
  }
  init();
})();