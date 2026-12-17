/* 🔠 Big, bold type on the day pages: each .ac-split (the Module Overview and the Training Agenda) gets the largest
   --ac-k, from 1.3 down to 0.8, at which neither pane (the Activity & Task Sequence, Today's Focus) is cut off.
   On a phone the page flows, so the type stays at 1. Presentation only: it reads layout and sets one CSS variable. */
(function(){
  const over = (el) => el && el.scrollHeight > el.clientHeight + 1;
  function fit(){
    document.querySelectorAll(".ac-split").forEach((s) => {
      if(matchMedia("(max-width:1000px)").matches){ s.style.setProperty("--ac-k", "1"); return; }
      const panes = [s.querySelector(".ac-focus"), s.querySelector(".ac-rows"), s.querySelector(".ac-seq")];
      let k = 1.3; s.style.setProperty("--ac-k", k);
      while(k > 0.8 && panes.some(over)){ k = Math.round((k - 0.02) * 100) / 100; s.style.setProperty("--ac-k", k); }
    });
  }
  let t = 0; const soon = () => { clearTimeout(t); t = setTimeout(fit, 30); };
  window.addEventListener("resize", soon);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
  new MutationObserver(() => { const els = document.querySelectorAll(".ac-split:not([data-fit-k])"); if(els.length){ els.forEach((e) => e.setAttribute("data-fit-k", "1")); fit(); soon(); } })
    .observe(document.documentElement, { childList: true, subtree: true });
  window.LSHFitText = { fit };
})();
