// Hand-drawn line icons share a 24-unit frame.
const glyphs = {
 crystal:'<path d="M4 8l4-5h8l4 5-8 13L4 8zm0 0h16M8 3l2 5 2 13 2-13 2-5"/>',
 river:'<path d="M2 7q2-3 5 0t5 0 5 0 5 0M2 12q2-3 5 0t5 0 5 0 5 0M2 17q2-3 5 0t5 0 5 0 5 0"/>',
 peak:'<path d="M2 19l7-12 3 6 3-4 7 10zm5-8 2 2 2-2m4-8 1 2m4 0-1 2m-7-2 1 1"/>',
 trail:'<path d="M6 4v9m-3 0h6M4 19c0-6 15 0 15-6S8 12 9 8s9 0 10-5"/>',
 sound: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9.1 9.1 0 010 13"/>',
 muted: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6"/>',
 settings: '<path d="M10 2h4l.6 2.4 2 .8 2.1-1.1 2.7 3-1.2 2 .6 1.8 2.2.7v3.2l-2.5.6-.8 1.9 1.1 2-2.6 2.5-2-1.2-2.1.8-.6 2.2h-3.3l-.5-2.3-2.1-.9-2 1L3 18.9l1.2-2.2-.8-1.8L1 14.2v-3.5l2.4-.7.8-1.9-1.1-2L5.8 3.6l2 1.1 1.7-.7Z" transform="translate(1.2 .7) scale(.9)"/><circle cx="12" cy="12" r="3.6"/>',
 full: '<path d="M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5"/>',
 exitfull: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
 pause:'<path d="M8.5 5v14m7-14v14" stroke-width="4"/>',
 play:'<path d="M6 3.5L20 12 6 20.5Z" fill="currentColor"/>',
 trophy:'<path d="M6 3h12l-1 7c-.8 5-9 5-10 0ZM6 5H2c0 3 .3 6 6 6m10-6h4q0 6-6 6M12 14c0 4 0 5-4 5m4-5c0 4 0 5 4 5m-9 2h10"/>',
 controls:'<path d="M8 6c-3-1-4.9 0-5.8 4.7L1 16q-.1 5 3.8 2.6L8 16h8l3.1 2.6q4 2.4 3.8-2.6l-1.3-5.6C20.8 6 19 5 16 6Q12 7.3 8 6Z"/><path d="M5 11h4m-2-2v4m9.2-1.2h.1m2-2h.1" stroke-width="2.1"/>',
 book:'<path d="M2.5 4c3-.8 6.5 0 9.5 2 3-2 6.5-2.8 9.5-2v14c-3-.8-6.5 0-9.5 2-3-2-6.5-2.8-9.5-2Zm9.5 2v14"/>',
 close:'<path d="M5 5l14 14m0-14L5 19"/>',
 coin:'<circle cx="12" cy="12" r="10.6" fill="#cd8323" stroke="#ffe190"/><circle cx="12" cy="12" r="8" fill="#edae34" stroke="#915414" stroke-width="1"/><path d="M12 5l5 7-5 7-5-7Z" fill="#fff09f" stroke="#995317" stroke-width=".8"/>',
 path:'<path d="M2 19L10 5l4 7 3-4 5 11Zm4-7 4 1 4-1"/>',
 right:'<path d="M3 12h17M13 4l8 8-8 8" stroke-width="3"/>',
 left:'<path d="M21 12H4M11 4l-8 8 8 8" stroke-width="3"/>',
 up:'<path d="M12 21V4M4 11l8-8 8 8" stroke-width="3"/>',
 down:'<path d="M12 3v17m-8-7 8 8 8-8" stroke-width="3"/>',
 again:'<path d="M4 5v6h6M4 11a8 8 0 1 1 2 7"/>',
}
export type Glyph=keyof typeof glyphs
export function icon(name:Glyph) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`
}
export function circle(action:string,label:string,shape:Glyph){
 return `<button type="button" class="disc" data-act="${action}" title="${label}" aria-label="${label}">${icon(shape)}</button>`
}
export function primary(action:string,label:string,shape:Glyph='play'){
 return `<button type="button" class="primary" data-act="${action}"><span class="plate"><i></i>${icon(shape)}${label}<i></i></span></button>`
}
export const crest='<img class="crest" src="./assets/ui/sun.svg" alt="">'
export const line='<div class="rule" aria-hidden="true"><i></i></div>'
export const brand='<div class="brand"><h1>Echoes</h1><p>of the Lost Kingdom</p></div>'
