export default function moveToPosition<T>(items: T[], index: number, target: number): T[] {
  const result = [...items];
  const [moved] = result.splice(index, 1);
  const clamped = Math.max(target, 0);
  result.splice(clamped, 0, moved);
  return result;
}
