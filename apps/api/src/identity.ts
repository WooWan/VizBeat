import { createHash } from 'node:crypto';

// 기존 사용자의 id가 바뀌지 않도록 Next.js 시절과 같은 방식(md5(ip + salt))을 유지한다.
export function generateUserId(ip: string, salt: string) {
  return createHash('md5')
    .update(ip + salt, 'utf-8')
    .digest('hex');
}
