import type { Command, Shape } from './types';

export interface GestureInfo { pose: Exclude<Shape, 'NONE' | 'OTHER'>; two?: Exclude<Shape, 'NONE' | 'OTHER'>; command: Command; name: string; does: string; how: string }
export const GESTURES: GestureInfo[] = [
  { pose: 'PALM', command: 'ORBIT', name: 'Open palm', does: 'Turn the model', how: 'Open your hand, then move it in any direction.' },
  { pose: 'PINCH', command: 'ZOOM', name: 'Pinch and drag', does: 'Zoom in and out', how: 'Touch thumb to index finger. Raise your hand to go closer, lower it to back away.' },
  { pose: 'FIST', command: 'EXPLODE', name: 'Fist and lift', does: 'Pull the floors apart', how: 'Close your hand and raise it. Lower it to put the building back together.' },
  { pose: 'TWO', command: 'SLICE', name: 'Two fingers', does: 'Slice through the building', how: 'Hold up two fingers. Lower your hand to cut lower.' },
  { pose: 'INDEX', command: 'POINT', name: 'Point and hold', does: 'Press what you point at', how: 'Point with your index finger and stay still until the ring closes.' },
  { pose: 'FOUR', command: 'SCAN', name: 'Four fingers', does: 'Walk through every floor', how: 'Hold up four fingers with your thumb folded in.' },
  { pose: 'THREE', command: 'RESET', name: 'Three fingers', does: 'Go back to the start view', how: 'Hold up three fingers.' },
  { pose: 'PINCH', two: 'PINCH', command: 'SPREAD', name: 'Two-hand pinch', does: 'Zoom by stretching', how: 'Pinch with both hands and pull them apart.' },
  { pose: 'PALM', two: 'TWO', command: 'FLOOR_2', name: 'Palm plus a count', does: 'Jump to floors 1 to 4', how: 'Open one hand and count the floor on the other.' },
  { pose: 'PALM', two: 'PALM', command: 'EXIT', name: 'Ten fingers', does: 'Reset and stop the camera', how: 'Hold both palms open for a second and a half.' },
];
export const COMMAND_LABEL: Record<Command, string> = {
  NONE: 'Waiting for a gesture', ORBIT: 'Turning', ZOOM: 'Zooming', SPREAD: 'Zooming with two hands', EXPLODE: 'Pulling floors apart', POINT: 'Pointing', SLICE: 'Slicing',
  RESET: 'Back to start', SCAN: 'Walking the floors', EXIT: 'Hold to stop', FLOOR_1: 'Floor 1', FLOOR_2: 'Floor 2', FLOOR_3: 'Floor 3', FLOOR_4: 'Floor 4',
};
