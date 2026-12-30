import type { GeometryPosition, PointerPosition, TextPoint, TextSegment, TextLine } from "./types";
export class TextGeometry {
 constructor(private getSegment:(id:string)=>TextSegment|undefined){}
 private textNode(root:Node){return root.ownerDocument?.createTreeWalker(root,NodeFilter.SHOW_TEXT).nextNode() as Text|null;}
 measureCaret(id:string,offset:number):GeometryPosition|null{
  const s=this.getSegment(id),el=s?.element;if(!el)return null;const node=this.textNode(el),at=Math.max(0,Math.min(offset,s.text.length)),r=el.ownerDocument.createRange();
  if(!node){const b=el.getBoundingClientRect();return{left:at===0?b.left:b.right,top:b.top,height:b.height,width:0};}
  r.setStart(node,Math.min(at,node.length));r.collapse(true);const b=r.getBoundingClientRect();if(b.height)return{left:b.left,top:b.top,height:b.height,width:0};
  const e=el.getBoundingClientRect();if(e.height)return{left:at===0?e.left:e.right,top:e.top,height:e.height,width:0};const line=el.parentElement?.getBoundingClientRect();if(line?.height)return{left:at===0?line.left:line.left,top:line.top,height:line.height,width:0};return{left:at===0?e.left:e.right,top:e.top,height:16,width:0};
 }
 measureCharacter(id:string,offset:number){const s=this.getSegment(id),node=s?.element&&this.textNode(s.element);if(!s||!node||!s.text.length)return this.measureCaret(id,offset);const i=Math.max(0,Math.min(offset,s.text.length-1)),r=s.element!.ownerDocument.createRange();r.setStart(node,i);r.setEnd(node,i+1);const b=r.getBoundingClientRect();return b.height?{left:b.left,top:b.top,height:b.height,width:b.width}:null;}
 pointFromPointer(line:TextLine,p:PointerPosition,segments:TextSegment[]):TextPoint|null{
  const list=segments.filter(s=>line.segmentIds.includes(s.id)&&s.element);let best:TextPoint|null=null,dist=Infinity;
  for(const s of list){const b=s.element!.getBoundingClientRect();if(p.x>=b.left&&p.x<=b.right&&p.y>=b.top&&p.y<=b.bottom){for(const i of (s.atomic ? [0,s.text.length] : Array.from({length:s.text.length+1},(_,index)=>index))){const g=this.measureCaret(s.id,i);if(g&&Math.abs(g.left-p.x)<dist){dist=Math.abs(g.left-p.x);best={lineId:line.id,segmentId:s.id,offset:i,affinity:"forward"};}}}else{const edge=p.x<b.left?0:s.text.length,d=Math.hypot(p.x-(edge?b.right:b.left),p.y-(b.top+b.height/2));if(d<dist){dist=d;best={lineId:line.id,segmentId:s.id,offset:edge,affinity:"forward"};}}}
  return best;
 }
}
