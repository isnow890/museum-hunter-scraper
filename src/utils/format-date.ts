export default function formatDate(date: Date, separator: string = ''): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}${separator}${mm}${separator}${dd}`;
}

/**
 * 운영 시간 문자열을 '시작 ~ 종료' 형태로 포맷팅합니다.
 * 예: '10:00~12:00' → '10:00 ~ 12:00'
 * @param operatingTime 원본 운영 시간 문자열
 * @returns 포맷팅된 운영 시간 문자열
 */
export function formatOperatingTime(operatingTime: string): string {
  if (operatingTime.includes('~')) {
    const parts = operatingTime.split('~');
    if (parts.length === 2) {
      return parts[0].trim() + ' ~ ' + parts[1].trim();
    }
  }
  return operatingTime;
}
