export interface Pt { x: number; y: number; z: number }
export type Shape = 'NONE' | 'PALM' | 'FIST' | 'INDEX' | 'TWO' | 'THREE' | 'FOUR' | 'PINCH' | 'OTHER';
/** What the current hands ask for. One command is live at a time, so none can fight another. */
export type Command =
  | 'NONE' | 'ORBIT' | 'ZOOM' | 'SPREAD' | 'EXPLODE' | 'POINT' | 'SLICE' | 'RESET' | 'SCAN' | 'EXIT'
  | 'FLOOR_1' | 'FLOOR_2' | 'FLOOR_3' | 'FLOOR_4';
export interface RawHand { label: string; landmarks: Pt[] }
export interface Hand extends RawHand { shape: Shape; palm: Pt; index: Pt; pinch: Pt; scale: number }
export interface Frame {
  hands: Hand[]; raw: Command; command: Command; progress: number; heldMs: number; t: number;
  /** Main control point, 0 to 1 in screen space. */
  anchor: { x: number; y: number }; spread: number;
}
export type EngineKind = 'browser' | 'python' | 'demo';
export type EngineStatus = 'off' | 'starting' | 'running' | 'error';
export const EMPTY: Frame = { hands: [], raw: 'NONE', command: 'NONE', progress: 0, heldMs: 0, t: 0, anchor: { x: 0.5, y: 0.5 }, spread: 0 };
