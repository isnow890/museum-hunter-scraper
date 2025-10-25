export default function getElapsedTime(startTime: Date): string {
  const endTime = new Date();
  const elapsed = ((endTime.getTime() - startTime.getTime()) / 1000).toFixed(2);
  return elapsed;
}
