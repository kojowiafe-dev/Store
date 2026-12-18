/**
 * Plain (non-client) module, so the Server Component page can import the
 * boot script as a real string. Anything exported from a 'use client' file
 * reaches a Server Component as a client reference, not as its value.
 */
export const THEME_KEY = 'cs-about-theme';
export const INTRO_KEY = 'cs-about-intro';

/**
 * Runs before first paint (see InlineScript): picks the saved theme, or the
 * device's light/dark setting on a first visit, and marks the intro as done
 * if it already played this session or the visitor prefers reduced motion.
 * It sets attributes on the page root, which is the script's parent element.
 */
export const V2_BOOT_SCRIPT = `(function(){try{var r=document.currentScript.parentElement;var t=localStorage.getItem('${THEME_KEY}');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}r.setAttribute('data-theme',t);r.setAttribute('data-theme-set','');if(sessionStorage.getItem('${INTRO_KEY}')||matchMedia('(prefers-reduced-motion: reduce)').matches){r.setAttribute('data-intro-done','')}}catch(e){}})()`;
