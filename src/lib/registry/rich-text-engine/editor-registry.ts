import { DEFAULT_EDITOR_OPTIONS, type EditorOptions, type PointerPosition, type TextPoint } from "./types";
import { TextSegmentRegistry } from "./text-segment-registry";
import { TextLineRegistry } from "./line-registry";
import { TextGeometry } from "./geometry";
import { CursorRegistry } from "./cursor-registry";
import { TextSelectionRegistry } from "./selection-registry";
export class RichTextEditorRegistry {
 readonly segments=new TextSegmentRegistry(); readonly lines:TextLineRegistry; readonly geometry:TextGeometry; readonly cursor:CursorRegistry; readonly selection:TextSelectionRegistry; readonly options:EditorOptions;
 private root:HTMLElement|null=null; private dragging=false;
 private keyHandler=(e:KeyboardEvent)=>this.handleKeyDown(e); private downHandler=(e:PointerEvent)=>this.handlePointerDown(e); private moveHandler=(e:PointerEvent)=>this.handlePointerMove(e); private upHandler=()=>{this.dragging=false;};
 constructor(options:Partial<EditorOptions>={}){this.options={...DEFAULT_EDITOR_OPTIONS,...options};this.lines=new TextLineRegistry(this.segments,this.options.lineHeight);this.geometry=new TextGeometry(id=>this.segments.get(id));this.cursor=new CursorRegistry(this.segments,this.lines,this.geometry);this.selection=new TextSelectionRegistry(this.segments,this.lines);}
 mount(root:HTMLElement){this.unmount();this.root=root;root.addEventListener("keydown",this.keyHandler);root.addEventListener("pointerdown",this.downHandler);root.ownerDocument.addEventListener("pointermove",this.moveHandler);root.ownerDocument.addEventListener("pointerup",this.upHandler);if(root.tabIndex<0)root.tabIndex=0;}
 unmount(){if(!this.root)return;this.root.removeEventListener("keydown",this.keyHandler);this.root.removeEventListener("pointerdown",this.downHandler);this.root.ownerDocument.removeEventListener("pointermove",this.moveHandler);this.root.ownerDocument.removeEventListener("pointerup",this.upHandler);this.root=null;this.dragging=false;}
 destroy(){this.unmount();this.cursor.clear();this.selection.clear();}
 setLineHeight(h:number){this.lines.setLineHeight(h);this.options.lineHeight=h;} getLineHeight(){return this.lines.getLineHeight();}
 setCursor(p:TextPoint){this.selection.clear();this.cursor.set(p);} setSelection(a:TextPoint,f:TextPoint){this.selection.set(a,f);this.cursor.set(f);}
 selectAll(){const s=this.selection.selectAll();if(s)this.cursor.set(s.focus);}
 handleKeyDown(e:KeyboardEvent){if(!this.cursor.get())return false;const mod=e.ctrlKey||e.metaKey,shift=e.shiftKey;let handled=true;
  if(mod&&e.key.toLowerCase()==="a"){e.preventDefault();this.selectAll();return true;}
  switch(e.key){case"ArrowLeft":case"ArrowRight":e.preventDefault();if(mod)(e.key==="ArrowLeft"?this.cursor.moveWordLeft():this.cursor.moveWordRight());else(e.key==="ArrowLeft"?this.cursor.moveLeft():this.cursor.moveRight());break;
   case"ArrowUp":case"ArrowDown":e.preventDefault();this.cursor.moveVertical(e.key==="ArrowUp"?-1:1);break;
   case"Home":case"End":e.preventDefault();this.cursor.moveToLineBoundary(e.key==="End");break;
   case"Escape":this.selection.clear();return true;default:handled=false;}
  if(handled){const c=this.cursor.get();if(c){const p:TextPoint={lineId:c.lineId,segmentId:c.segmentId,offset:c.offset,affinity:c.affinity};if(shift){const range=this.selection.get();if(range)this.selection.extend(p);else this.selection.set({lineId:current.lineId,segmentId:current.segmentId,offset:current.offset,affinity:current.affinity},p);}else this.selection.clear();}}return handled;
 }
 handlePointerDown(e:PointerEvent){if(!this.root||!(e.target instanceof Node)||!this.root.contains(e.target))return false;const p=this.pointFromPointer({x:e.clientX,y:e.clientY});if(!p)return false;this.root.focus({preventScroll:true});this.cursor.set(p);this.selection.collapse(p);this.dragging=true;return true;}
 handlePointerMove(e:PointerEvent){if(!this.dragging)return;const p=this.pointFromPointer({x:e.clientX,y:e.clientY});if(p){this.cursor.set(p);this.selection.extend(p);}}
 handlePointerUp(){this.dragging=false;}
 pointFromPointer(p:PointerPosition):TextPoint|null{const lines=this.lines.all();let chosen=lines[0],best=Infinity;for(const l of lines){const r=l.element?.getBoundingClientRect(),top=r?.top??l.top,h=r?.height??l.height,d=p.y<top?top-p.y:p.y>top+h?p.y-top-h:0;if(d<best){best=d;chosen=l;}}const ss=chosen.segmentIds.map(id=>this.segments.get(id)).filter(Boolean) as NonNullable<ReturnType<TextSegmentRegistry["get"]>>[];return this.geometry.pointFromPointer(chosen,p,ss);}
}
