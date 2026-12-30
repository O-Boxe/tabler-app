import type { LineId, TextLine } from "./types";
import type { TextSegmentRegistry } from "./text-segment-registry";
let sequence=0;
export class TextLineRegistry {
 private lines=new Map<LineId,TextLine>(); private order:LineId[]=[]; private lineHeight:number;
 constructor(private segments:TextSegmentRegistry,lineHeight=24){this.lineHeight=lineHeight;this.createLine();}
 createLine(segmentIds:string[]=[],index=this.order.length){const line:TextLine={id:"line-"+(++sequence),segmentIds:[...segmentIds],height:this.lineHeight,top:0,element:null};this.lines.set(line.id,line);this.order.splice(Math.max(0,Math.min(index,this.order.length)),0,line.id);return line;}
 get(id:LineId){return this.lines.get(id);} all(){return this.order.map(id=>this.lines.get(id)!).filter(Boolean);} ids(){return [...this.order];} indexOf(id:LineId){return this.order.indexOf(id);} first(){return this.lines.get(this.order[0])!;} last(){return this.lines.get(this.order.at(-1)!)!;}
 setElement(id:LineId,element:HTMLElement|null){this.require(id).element=element;}
 setSegments(id:LineId,ids:string[]){for(const line of this.all())if(line.id!==id)line.segmentIds=line.segmentIds.filter(x=>!ids.includes(x));this.require(id).segmentIds=[...ids];}
 addSegment(lineId:LineId,segmentId:string,index?:number){const l=this.require(lineId);if(l.segmentIds.includes(segmentId))return;l.segmentIds.splice(index===undefined?l.segmentIds.length:Math.max(0,Math.min(index,l.segmentIds.length)),0,segmentId);}
 removeSegment(lineId:LineId,segmentId:string){const l=this.require(lineId);l.segmentIds=l.segmentIds.filter(x=>x!==segmentId);}
 split(lineId:LineId,segmentId:string,offset:number){const l=this.require(lineId),i=l.segmentIds.indexOf(segmentId),s=this.segments.get(segmentId);if(i<0||!s)throw new Error("Segment not in line");const right=this.segments.create({text:s.text.slice(offset),style:s.style,classes:s.classes,attributes:s.attributes,marks:s.marks,metadata:s.metadata,atomic:s.atomic,selectable:s.selectable});this.segments.setText(segmentId,s.text.slice(0,offset));const moved=l.segmentIds.slice(i+1);l.segmentIds=l.segmentIds.slice(0,i+1);return this.createLine([right.id,...moved],this.indexOf(lineId)+1);}
 mergeWithNext(id:LineId){const i=this.indexOf(id),l=this.require(id),next=this.lines.get(this.order[i+1]??"");if(!next)return l;l.segmentIds.push(...next.segmentIds);this.lines.delete(next.id);this.order.splice(i+1,1);return l;}
 setLineHeight(height:number){if(!Number.isFinite(height)||height<=0)throw new Error("Line height must be positive");this.lineHeight=height;for(const l of this.all())l.height=height;}
 setHeight(id:LineId,height:number){if(!Number.isFinite(height)||height<=0)return;this.require(id).height=height;}
 getLineHeight(){return this.lineHeight;} setTop(id:LineId,top:number){this.require(id).top=top;}
 remove(id:LineId){if(this.order.length===1){this.require(id).segmentIds=[];return;}this.lines.delete(id);this.order=this.order.filter(x=>x!==id);}
 private require(id:LineId){const l=this.get(id);if(!l)throw new Error("Unknown line: "+id);return l;}
}
