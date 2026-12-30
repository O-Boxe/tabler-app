import type { SelectionState, TextPoint } from "./types";
import type { TextSegmentRegistry } from "./text-segment-registry";
import type { TextLineRegistry } from "./line-registry";
export class TextSelectionRegistry {
 private value:SelectionState|null=null;
 constructor(private segments:TextSegmentRegistry,private lines:TextLineRegistry){}
 get(){return this.value?{...this.value,anchor:{...this.value.anchor},focus:{...this.value.focus}}:null;} clear(){this.value=null;} isActive(){return !!this.value&&!this.value.collapsed;}
 collapse(p:TextPoint){return this.set(p,p);} extend(p:TextPoint){return this.set(this.value?.anchor??p,p);}
 set(anchor:TextPoint,focus:TextPoint){const c=this.compare(anchor,focus);this.value={anchor:{...anchor},focus:{...focus},direction:c===0?"none":c<0?"forward":"backward",collapsed:c===0};return this.get()!;}
 selectAll(){const a=this.lines.first(),b=this.lines.last(),s=this.segments.get(a.segmentIds[0]??""),e=this.segments.get(b.segmentIds.at(-1)??"");if(!s||!e)return null;return this.set({lineId:a.id,segmentId:s.id,offset:0,affinity:"forward"},{lineId:b.id,segmentId:e.id,offset:e.text.length,affinity:"backward"});}
 getOrderedRange(){if(!this.value)return null;return this.value.direction==="backward"?{start:this.value.focus,end:this.value.anchor}:{start:this.value.anchor,end:this.value.focus};}
 contains(p:TextPoint){const r=this.getOrderedRange();return !!r&&this.compare(p,r.start)>=0&&this.compare(p,r.end)<=0;}
 private compare(a:TextPoint,b:TextPoint){const ld=this.lines.indexOf(a.lineId)-this.lines.indexOf(b.lineId);if(ld)return ld;const l=this.lines.get(a.lineId),sd=(l?.segmentIds.indexOf(a.segmentId)??0)-(l?.segmentIds.indexOf(b.segmentId)??0);return sd||a.offset-b.offset;}
}
