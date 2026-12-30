import type { GeometryPosition, PointerPosition, TextPoint, TextSegment, TextLine } from "./types";

export class TextGeometry {
 constructor(private getSegment:(id:string)=>TextSegment|undefined){}

 private textNode(root:Node){
  return root.ownerDocument?.createTreeWalker(root,NodeFilter.SHOW_TEXT).nextNode() as Text|null;
 }

 private measureCharacterRect(node:Text,offset:number){
  if(offset<0||offset>=node.length)return null;
  const range=node.ownerDocument.createRange();
  range.setStart(node,offset);
  range.setEnd(node,offset+1);
  const rects=range.getClientRects();
  const rect=rects.length?rects[0]:range.getBoundingClientRect();
  return rect.width||rect.height?rect:null;
 }

 measureCaret(id:string,offset:number,affinity:"forward"|"backward"="forward"):GeometryPosition|null{
  const segment=this.getSegment(id),element=segment?.element;
  if(!element)return null;

  const node=this.textNode(element);
  const at=Math.max(0,Math.min(offset,segment.text.length));
  const elementRect=element.getBoundingClientRect();

  if(!node){
   const parentRect=element.parentElement?.getBoundingClientRect();
   const left=at===0?elementRect.left:elementRect.right;
   return{left,top:elementRect.top||parentRect?.top||0,height:elementRect.height||parentRect?.height||16,width:0};
  }

  // Use the adjacent glyph's own rectangle. A logical line can contain
  // several visual rows after automatic wrapping, so its parent rectangle
  // must never be used as the caret's vertical position.
  const before=this.measureCharacterRect(node,at-1);
  const after=this.measureCharacterRect(node,at);
  const visualRect=affinity==="backward"?(before??after):(after??before);
  let left:number;

  if(affinity==="backward"&&before) left=before.right;
  else if(after) left=after.left;
  else if(before) left=before.right;
  else {
   const range=element.ownerDocument.createRange();
   range.setStart(node,Math.min(at,node.length));
   range.collapse(true);
   const rect=range.getBoundingClientRect();
   left=rect.height||rect.width?rect.left:(at===0?elementRect.left:elementRect.right);
  }

  if(visualRect) return{left,top:visualRect.top,height:visualRect.height||elementRect.height||16,width:0};

  const fallback=element.parentElement?.getBoundingClientRect()??elementRect;
  return{left,top:fallback.top,height:fallback.height||16,width:0};
 }

 measureCharacter(id:string,offset:number){
  const segment=this.getSegment(id),node=segment?.element&&this.textNode(segment.element);
  if(!segment||!node||!segment.text.length)return this.measureCaret(id,offset);
  const rect=this.measureCharacterRect(node,Math.max(0,Math.min(offset,segment.text.length-1)));
  return rect?{left:rect.left,top:rect.top,height:rect.height,width:rect.width}:null;
 }

 pointFromPointer(line:TextLine,p:PointerPosition,segments:TextSegment[]):TextPoint|null{
  const list=segments.filter(s=>line.segmentIds.includes(s.id)&&s.element);
  let best:TextPoint|null=null,dist=Infinity;
  for(const segment of list){
   const offsets=segment.atomic
    ?[0,segment.text.length]
    :Array.from({length:segment.text.length+1},(_,index)=>index);
   for(const offset of offsets){
    const affinities:("forward"|"backward")[]=segment.atomic
      ?[offset===0?"forward":"backward"]
      :offset>0&&offset<segment.text.length?["forward","backward"]:[offset===0?"forward":"backward"];
    for(const affinity of affinities){
     const measured=this.measureCaret(segment.id,offset,affinity);
     if(!measured)continue;
     const distance=Math.hypot(
      measured.left-p.x,
      measured.top+measured.height/2-p.y
     );
     if(distance<dist){
      dist=distance;
      best={lineId:line.id,segmentId:segment.id,offset,affinity};
     }
    }
   }
  }
  return best;
 }
}
