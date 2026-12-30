import type { SegmentId, TextSegment, TextSegmentInput } from "./types";
let sequence = 0;
export class TextSegmentRegistry {
 private segments = new Map<SegmentId,TextSegment>(); private order: SegmentId[] = [];
 create(input: TextSegmentInput,index=this.order.length): TextSegment {
  const id=input.id ?? "segment-"+(++sequence); if(this.segments.has(id)) throw new Error("Duplicate segment: "+id);
  const classes=[...(Array.isArray(input.className)?input.className:input.className?[input.className]:[]),...(input.classes??[])];
  const item:TextSegment={...input,id,text:input.text,style:{...(input.style??{})},classes,attributes:{...(input.attributes??{})},marks:[...(input.marks??[])],metadata:{...(input.metadata??{})},element:null};
  this.segments.set(id,item); this.order.splice(Math.max(0,Math.min(index,this.order.length)),0,id); return item;
 }
 get(id:SegmentId){return this.segments.get(id);} all(){return this.order.map(id=>this.segments.get(id)!).filter(Boolean);} ids(){return [...this.order];}
 indexOf(id:SegmentId){return this.order.indexOf(id);} first(){return this.get(this.order[0]??"");} last(){return this.get(this.order.at(-1)??"");}
 update(id:SegmentId,patch:Partial<Omit<TextSegmentInput,"id">>){const s=this.require(id);Object.assign(s,patch);if(patch.style)s.style={...s.style,...patch.style};if(patch.classes||patch.className)s.classes=[...(Array.isArray(patch.className)?patch.className:patch.className?[patch.className]:s.classes),...(patch.classes??[])];return s;}
 setText(id:SegmentId,text:string){return this.update(id,{text});}
 insertText(id:SegmentId,offset:number,text:string){const s=this.require(id),i=Math.max(0,Math.min(offset,s.text.length));s.text=s.text.slice(0,i)+text+s.text.slice(i);return s;}
 deleteText(id:SegmentId,from:number,to:number){const s=this.require(id),a=Math.max(0,Math.min(from,to)),b=Math.min(s.text.length,Math.max(from,to)),removed=s.text.slice(a,b);s.text=s.text.slice(0,a)+s.text.slice(b);return removed;}
 bindElement(id:SegmentId,element:HTMLElement|null){this.require(id).element=element;}
 remove(id:SegmentId){const s=this.segments.get(id);if(!s)return;this.segments.delete(id);this.order=this.order.filter(x=>x!==id);return s;}
 move(id:SegmentId,index:number){this.require(id);this.order=this.order.filter(x=>x!==id);this.order.splice(Math.max(0,Math.min(index,this.order.length)),0,id);}
 clear(){this.segments.clear();this.order=[];} getText(){return this.all().map(s=>s.text).join("");}
 private require(id:SegmentId){const s=this.get(id);if(!s)throw new Error("Unknown segment: "+id);return s;}
}
