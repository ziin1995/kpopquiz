// 닉네임 없이 시작할 때 자동으로 붙이는 랭킹용 이름 (최대 16자)
const ADJ = ['Neon', 'Lucky', 'Starry', 'Dreamy', 'Golden', 'Pastel', 'Cosmic', 'Sparkly', 'Velvet', 'Sunny', 'Swift', 'Bright', 'Mellow', 'Cherry', 'Moonlit', 'Electric'];
const NOUN = ['Maknae', 'Bias', 'Idol', 'Stan', 'Encore', 'Fancam', 'Bop', 'Debut', 'Chorus', 'Lightstick', 'Visual', 'Rapper', 'Dancer', 'Center', 'Trainee', 'Comeback'];

export function randomNickname(): string {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  for (let i = 0; i < 20; i++) {
    const n = `${pick(ADJ)}${pick(NOUN)}${Math.floor(Math.random() * 90) + 10}`;
    if (n.length <= 16) return n;
  }
  return `Fan${Math.floor(Math.random() * 9000) + 1000}`;
}
