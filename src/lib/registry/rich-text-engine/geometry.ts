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
  const lineRect=element.parentElement?.getBoundingClientRect();
  const elementRect=element.getBoundingClientRect();
  const verticalRect=lineRect?.height?lineRect:elementRect;

  if(!node){
   const left=at===0?elementRect.left:elementRect.right;
   return{left,top:verticalRect.top,height:verticalRect.height||16,width:0};
  }

  // Collapsed ranges are inconsistent in Firefox around whitespace, punctuation,
  // and some glyph boundaries. Derive the x-coordinate from the adjacent glyph.
  const before=this.measureCharacterRect(node,at-1);
  const after=this.measureCharacterRect(node,at);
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

  return{
   left,
   top:verticalRect.top,
   height:verticalRect.height||elementRect.height||16,
   width:0
  };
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
   const bounds=segment.element!.getBoundingClientRect();
   if(p.x>=bounds.left&&p.x<=bounds.right&&p.y>=bounds.top&&p.y<=bounds.bottom){
    const offsets=segment.atomic?[0,segment.text.length]:Array.from({length:segment.text.length+1},(_,index)=>index);
    for(const offset of offsets){
     const geometry=this.measureCaret(segment.id,offset);
     if(geometry&&Math.abs(geometry.left-p.x)<dist){
      dist=Math.abs(geometry.left-p.x);
      best={lineId:line.id,segmentId:segment.id,offset,affinity:"forward"};
     }
    }
   }else{
    const edge=p.x<bounds.left?0:segment.text.length;
    const distance=Math.hypot(p.x-(edge?bounds.right:bounds.left),p.y-(bounds.top+bounds.height/2));
    if(distance<dist){
     dist=distance;
     best={lineId:line.id,segmentId:segment.id,offset:edge,affinity:"forward"};
    }
   }
  }
  return best;
 }
}
