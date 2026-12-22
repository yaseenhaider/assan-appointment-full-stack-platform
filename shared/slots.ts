export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(total: number): string {
  const h = String(Math.floor(total / 60)).padStart(2, "0");
  const m = String(total % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export function generateSlots(start: string, end: string, minutes: number): string[] {
  const slots: string[] = [];
  const last = toMinutes(end);
  for (let t = toMinutes(start); t + minutes <= last; t += minutes) {
    slots.push(fromMinutes(t));
  }
  return slots;
}
