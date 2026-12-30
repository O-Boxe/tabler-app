export type SegmentId = string;
export type LineId = string;
export interface TextStyle { [key: string]: string | number | boolean | null | undefined; fontFamily?: string; fontSize?: string | number; fontWeight?: string | number; fontStyle?: string; color?: string; textDecoration?: string; letterSpacing?: string | number; lineHeight?: string | number; }
export interface TextSegmentInput { id?: SegmentId; text: string; style?: TextStyle; className?: string | string[]; classes?: string[]; attributes?: Record<string,string>; marks?: Array<{type:string;attrs?:Record<string,unknown>}>; metadata?: Record<string,unknown>; atomic?: boolean; selectable?: boolean; }
export interface TextSegment extends Omit<TextSegmentInput,"id"> { id: SegmentId; style: TextStyle; classes: string[]; element: HTMLElement | null; }
export interface TextLine { id: LineId; segmentIds: SegmentId[]; height: number; top: number; element: HTMLElement | null; }
export interface TextPoint { lineId: LineId; segmentId: SegmentId; offset: number; affinity: "forward" | "backward"; }
export interface CursorState extends TextPoint { left: number; top: number; height: number; preferredX: number | null; visible: boolean; }
export interface SelectionState { anchor: TextPoint; focus: TextPoint; direction: "forward" | "backward" | "none"; collapsed: boolean; }
export interface EditorOptions { lineHeight: number; cursorWidth: number; cursorColor: string; wordBreak: "word" | "character"; selectOnFocus: boolean; className?: string; }
export interface GeometryPosition { left: number; top: number; height: number; width: number; }
export interface PointerPosition { x: number; y: number; }
export const DEFAULT_EDITOR_OPTIONS: EditorOptions = { lineHeight: 24, cursorWidth: 1, cursorColor: "currentColor", wordBreak: "word", selectOnFocus: false };
