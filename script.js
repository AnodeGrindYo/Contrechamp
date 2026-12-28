(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const state = { books: [], categories: [], search: "", category: "", level: "", format: "" };
  const list = $("#book-list"), empty = $("#empty-state");
  const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("fr").replace(/[’']/g," ").replace(/[^a-z0-9]+/g," ").trim();

  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function populateFilters(data) {
    data.categories.forEach((c, i) => {
      const option = new Option(c.name, c.name); $("#category-filter").add(option);
      const item = make("button","category-item");
      item.type = "button";
      const left = make("span");
      left.append(make("span","category-index",`THÈME ${String(i+1).padStart(2,"0")}`));
      left.append(make("span","category-name",c.name));
      item.append(left, make("span","category-count",`${c.bookIds.length} LIVRES`));
      item.addEventListener("click", () => {
        state.category = state.category === c.name ? "" : c.name;
        $("#category-filter").value = state.category;
        render(); $("#catalogue").scrollIntoView({behavior:"smooth"});
      });
      $("#category-grid").append(item);
    });
    data.levels.forEach(level => $("#level-filter").add(new Option(level,level)));
  }
  function updateActiveCategory() {
    const el = $("#active-category");
    el.hidden = !state.category;
    el.textContent = state.category ? `CATÉGORIE SÉLECTIONNÉE  /  ${state.category}   ×` : "";
    if (state.category) {
      el.tabIndex = 0; el.role = "button"; el.setAttribute("aria-label","Retirer le filtre de catégorie");
      el.onclick = () => { state.category=""; $("#category-filter").value=""; render(); };
    } else { el.onclick = null; }
    document.querySelectorAll(".category-item").forEach((item,i) => item.classList.toggle("active",state.categories[i]?.name === state.category));
  }
  function render() {
    const q = normalize(state.search);
    const results = state.books.filter(b => {
      const haystack = normalize(`${b.title} ${b.author}`);
      return (!q || haystack.includes(q)) &&
        (!state.category || b.categories.includes(state.category)) &&
        (!state.level || b.level === state.level) &&
        (!state.format || b.format === state.format);
    });
    list.replaceChildren();
    results.forEach(book => {
      const article = make("article","book");
      article.append(make("span","book-number",String(book.id).padStart(2,"0")));
      const main = make("div","book-main");
      main.append(make("h3","book-title",book.title));
      if (book.author) main.append(make("p","book-author",book.author));
      const meta = make("div","book-meta");
      meta.append(make("span","tag",book.format),make("span","tag level",book.level));
      book.categories.forEach(c => meta.append(make("span","tag",c)));
      main.append(meta);
      const desc = make("p","book-description",book.description);
      desc.hidden = true;
      main.append(desc);
      const actions = make("div","book-actions");
      const toggle = make("button","details-toggle","Détails +");
      toggle.type="button"; toggle.setAttribute("aria-expanded","false");
      toggle.addEventListener("click",() => {
        desc.hidden = !desc.hidden;
        toggle.textContent = desc.hidden ? "Détails +" : "Réduire −";
        toggle.setAttribute("aria-expanded",String(!desc.hidden));
      });
      const link = make("a","download");
      link.href = book.file;
      link.download = book.originalFile;
      link.setAttribute("aria-label",`Télécharger ${book.title} (${book.format})`);
      link.append(make("span","","↓"),document.createTextNode("Télécharger"));
      actions.append(toggle,link);
      article.append(main,actions);
      list.append(article);
    });
    $("#result-count").textContent = `${results.length} ouvrage${results.length!==1?"s":""}`;
    $("#filter-count").textContent = [state.category,state.level,state.format].filter(Boolean).length;
    empty.hidden = results.length !== 0;
    list.hidden = results.length === 0;
    updateActiveCategory();
  }
  function reset() {
    state.search=state.category=state.level=state.format="";
    $("#search").value=$("#category-filter").value=$("#level-filter").value=$("#format-filter").value="";
    render();
  }
  async function init() {
    try {
      const response = await fetch("data/books.json");
      if (!response.ok) throw new Error(`Catalogue inaccessible (${response.status})`);
      const data = await response.json();
      state.books = data.books; state.categories = data.categories;
      $("#total-count").textContent = state.books.length;
      populateFilters(data); render();
      $("#search").addEventListener("input",e=>{state.search=e.target.value;render();});
      $("#category-filter").addEventListener("change",e=>{state.category=e.target.value;render();});
      $("#level-filter").addEventListener("change",e=>{state.level=e.target.value;render();});
      $("#format-filter").addEventListener("change",e=>{state.format=e.target.value;render();});
      $("#reset").addEventListener("click",reset); $("#empty-reset").addEventListener("click",reset);
      $("#filter-toggle").addEventListener("click",()=>{
        const open=$("#filters").classList.toggle("open");
        $("#filter-toggle").setAttribute("aria-expanded",String(open));
        $("#filter-toggle").lastElementChild.textContent=open?"−":"＋";
      });
      document.addEventListener("keydown",e=>{
        if(e.key==="/" && !["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName)){e.preventDefault();$("#search").focus();}
        if(e.key==="Escape" && document.activeElement===$("#search")){$("#search").value="";state.search="";render();}
      });
    } catch (error) {
      list.replaceChildren(make("p","book-description",`Impossible de charger le catalogue : ${error.message}. Vérifiez que le dossier data/ est présent.`));
      $("#result-count").textContent="Erreur de chargement";
    }
  }
  init();
})();
