// Treat repeated missed frames as pressure even on 90/120 Hz displays.
// A single long frame (e.g. first shader compilation) should not resize.
export function mobileRate(fps:number,slow:number){
  return slow>=4?Math.min(fps,35):slow>=2?Math.min(fps,48):fps
}
