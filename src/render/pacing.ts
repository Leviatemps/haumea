// Treat repeated missed frames as pressure even on 90/120 Hz displays.
// A single long frame (e.g. first shader compilation) should not resize.
export function mobileRate(fps:number,slow:number){
  return slow>=4?Math.min(fps,35):slow>=2?Math.min(fps,48):fps
}

// First remove optional effects, then use two small resolution steps.
// Restore sharpness before bringing the effects back.
export class HdPacing {
  level=0
  private good=0
  private slow=0
  get scale(){return [1,1,.95,.9][this.level]}
  sample(fps:number){
    this.good=fps>=58?this.good+1:0
    this.slow=fps<55?this.slow+1:0
    if(fps<36||this.slow>=2){
      this.level=Math.min(3,this.level+1)
      this.slow=0
    }else if(this.good>=12){
      this.level=Math.max(0,this.level-1)
      this.good=0
    }
  }
}
