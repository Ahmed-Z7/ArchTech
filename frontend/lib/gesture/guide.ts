import type { Command, Shape } from './types';
import { tr } from '@/lib/lang';

export interface GestureInfo { pose: Exclude<Shape, 'NONE' | 'OTHER'>; two?: Exclude<Shape, 'NONE' | 'OTHER'>; command: Command; name: string; does: string; how: string }
export const GESTURES: GestureInfo[] = [
  { pose: 'PALM', command: 'ORBIT', name: tr('Open palm', 'كف مفتوح'), does: tr('Turn the model', 'لف الموديل'), how: tr('Open your hand, then move it in any direction.', 'افتح إيدك وحركها في أي اتجاه.') },
  { pose: 'PINCH', command: 'ZOOM', name: tr('Pinch and drag', 'قرصة وسحب'), does: tr('Zoom in and out', 'قرّب وبعّد'), how: tr('Touch thumb to index finger. Raise your hand to go closer, lower it to back away.', 'المس الإبهام بالسبابة. ارفع إيدك تقرّب، ونزّلها تبعّد.') },
  { pose: 'FIST', command: 'EXPLODE', name: tr('Fist and lift', 'قبضة لفوق'), does: tr('Pull the floors apart', 'فك الأدوار عن بعض'), how: tr('Close your hand and raise it. Lower it to put the building back together.', 'اقفل إيدك وارفعها. نزّلها والمبنى يرجع يتجمع.') },
  { pose: 'TWO', command: 'SLICE', name: tr('Two fingers', 'صباعين'), does: tr('Slice through the building', 'اقطع المبنى بالعرض'), how: tr('Hold up two fingers. Lower your hand to cut lower.', 'ارفع صباعين. كل ما تنزّل إيدك القطع ينزل.') },
  { pose: 'INDEX', command: 'POINT', name: tr('Point and hold', 'شاور واثبت'), does: tr('Press what you point at', 'دوس على اللي بتشاور عليه'), how: tr('Point with your index finger and stay still until the ring closes.', 'شاور بالسبابة واثبت لحد ما الدايرة تقفل.') },
  { pose: 'FOUR', command: 'SCAN', name: tr('Four fingers', 'أربع صوابع'), does: tr('Walk through every floor', 'لف على الأدوار دور دور'), how: tr('Hold up four fingers with your thumb folded in.', 'ارفع أربع صوابع والإبهام متني.') },
  { pose: 'THREE', command: 'RESET', name: tr('Three fingers', 'تلات صوابع'), does: tr('Go back to the start view', 'ارجع لأول منظر'), how: tr('Hold up three fingers.', 'ارفع تلات صوابع.') },
  { pose: 'PINCH', two: 'PINCH', command: 'SPREAD', name: tr('Two-hand pinch', 'قرصة بالإيدين'), does: tr('Zoom by stretching', 'مط الموديل عشان تقرّب'), how: tr('Pinch with both hands and pull them apart.', 'اقرص بإيديك الاتنين وابعدهم عن بعض.') },
  { pose: 'PALM', two: 'TWO', command: 'FLOOR_2', name: tr('Palm plus a count', 'كف وعدد'), does: tr('Jump to floors 1 to 4', 'روح لدور من 1 لـ 4'), how: tr('Open one hand and count the floor on the other.', 'افتح إيد، وعد رقم الدور على الإيد التانية.') },
  { pose: 'PALM', two: 'PALM', command: 'EXIT', name: tr('Ten fingers', 'العشر صوابع'), does: tr('Reset and stop the camera', 'رجّع كل حاجة واقفل الكاميرا'), how: tr('Hold both palms open for a second and a half.', 'افتح كفوفك الاتنين ثانية ونص.') },
];
export const COMMAND_LABEL: Record<Command, string> = {
  NONE: tr('Waiting for a gesture', 'مستني حركة'), ORBIT: tr('Turning', 'بيلف'), ZOOM: tr('Zooming', 'زووم'), SPREAD: tr('Zooming with two hands', 'زووم بالإيدين'), EXPLODE: tr('Pulling floors apart', 'بيفك الأدوار'), POINT: tr('Pointing', 'بيشاور'), SLICE: tr('Slicing', 'بيقطع'),
  RESET: tr('Back to start', 'رجوع للأول'), SCAN: tr('Walking the floors', 'بيلف على الأدوار'), EXIT: tr('Hold to stop', 'اثبت عشان يقفل'), FLOOR_1: tr('Floor 1', 'الدور 1'), FLOOR_2: tr('Floor 2', 'الدور 2'), FLOOR_3: tr('Floor 3', 'الدور 3'), FLOOR_4: tr('Floor 4', 'الدور 4'),
};
