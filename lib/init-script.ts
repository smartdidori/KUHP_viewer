/**
 * Runs before first paint: applies the stored theme, text size and reading
 * mode so the page does not flash. Kept outside "use client" modules, whose
 * non-component exports become client references on the server.
 */
export const initScript =
  `try{var d=document.documentElement,t=localStorage.getItem('kuhp-theme');if(t==='light'||t==='dark')d.dataset.theme=t;` +
  `var f=localStorage.getItem('kuhp-font');if(f==='sm'||f==='lg'||f==='xl')d.dataset.font=f;` +
  `if(localStorage.getItem('kuhp-baca')==='1')d.dataset.baca='1';}catch(e){}`;
