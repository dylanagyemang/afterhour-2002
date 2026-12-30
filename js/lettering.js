// Letters made of bars, for words on things that are built, not painted. Each is up to six wide and ten high: [x0, x1, y0, y1].
const BARS = {
  C: [[0, 2, 0, 10], [2, 6, 8.1, 10], [2, 6, 0, 1.9]], E: [[0, 2, 0, 10], [2, 5.8, 8.1, 10], [2, 5.2, 4.1, 5.9], [2, 5.8, 0, 1.9]], I: [[0, 2, 0, 10]], L: [[0, 2, 0, 10], [2, 5.6, 0, 1.9]],
  N: [[0, 1.8, 0, 10], [1.8, 2.8, 5.4, 8.6], [2.8, 3.8, 3, 6.4], [3.8, 5.6, 0, 10]], O: [[0, 1.9, 0, 10], [4.1, 6, 0, 10], [1.9, 4.1, 8.2, 10], [1.9, 4.1, 0, 1.8]], P: [[0, 2, 0, 10], [2, 6, 8.2, 10], [4.2, 6, 5.4, 8.2], [2, 6, 3.6, 5.4]],
  S: [[0, 6, 8.2, 10], [0, 1.9, 5.9, 8.2], [0, 6, 4.1, 5.9], [4.1, 6, 1.8, 4.1], [0, 6, 0, 1.8]], W: [[0, 1.8, 0, 10], [1.8, 3.2, 0, 1.8], [3.2, 4.8, 0, 6.5], [4.8, 6.2, 0, 1.8], [6.2, 8, 0, 10]]
};
// bar(x0, x1, y0, y1) draws one of them. x runs from the middle of the word to the reader's right, y up from its foot.
export function word(text, long, high, bar) {
  const w = [...text].map(c => Math.max(...BARS[c].map(q => q[1])) + 1.7), k = long / w.reduce((a, b) => a + b, -1.7); let x = -long / 2;
  [...text].forEach((c, i) => { for (const [a, b, d, e] of BARS[c]) bar(x + a * k, x + b * k, d * high / 10, e * high / 10); x += w[i] * k; });
}
