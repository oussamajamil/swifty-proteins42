export type Axis = [number, number, number];

function symmetricEigen(matrix: number[][]): { values: number[]; vectors: Axis[] } {
  const a = matrix.map((row) => row.slice());
  const v = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  for (let sweep = 0; sweep < 50; sweep++) {
    const offDiagonal = a[0][1] ** 2 + a[0][2] ** 2 + a[1][2] ** 2;
    if (offDiagonal < 1e-18) break;

    for (const [p, q] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ]) {
      if (Math.abs(a[p][q]) < 1e-18) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1);
      const s = t * c;
      for (let k = 0; k < 3; k++) {
        const akp = a[k][p];
        const akq = a[k][q];
        a[k][p] = c * akp - s * akq;
        a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < 3; k++) {
        const apk = a[p][k];
        const aqk = a[q][k];
        a[p][k] = c * apk - s * aqk;
        a[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < 3; k++) {
        const vkp = v[k][p];
        const vkq = v[k][q];
        v[k][p] = c * vkp - s * vkq;
        v[k][q] = s * vkp + c * vkq;
      }
    }
  }

  const vectors = [0, 1, 2].map((column): Axis => [v[0][column], v[1][column], v[2][column]]);
  return { values: [a[0][0], a[1][1], a[2][2]], vectors };
}

/**
 * Principal axes of a set of points (PCA): the direction in which the molecule is longest,
 * then the second longest, then the thinnest. Used to choose a pleasant initial view.
 *
 * @param positions flat [x, y, z, x, y, z, …] array
 * @returns three orthonormal axes, from largest to smallest spread (right-handed)
 */
export function principalAxes(positions: ArrayLike<number>): [Axis, Axis, Axis] {
  const count = Math.floor(positions.length / 3);
  if (count < 2) {
    return [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
  }

  let mx = 0;
  let my = 0;
  let mz = 0;
  for (let i = 0; i < count; i++) {
    mx += positions[i * 3];
    my += positions[i * 3 + 1];
    mz += positions[i * 3 + 2];
  }
  mx /= count;
  my /= count;
  mz /= count;

  const covariance = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < count; i++) {
    const d = [positions[i * 3] - mx, positions[i * 3 + 1] - my, positions[i * 3 + 2] - mz];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) covariance[r][c] += d[r] * d[c];
  }

  const { values, vectors } = symmetricEigen(covariance);
  const order = [0, 1, 2].sort((i, j) => values[j] - values[i]);
  const major = vectors[order[0]];
  const middle = vectors[order[1]];
  const minor: Axis = [
    major[1] * middle[2] - major[2] * middle[1],
    major[2] * middle[0] - major[0] * middle[2],
    major[0] * middle[1] - major[1] * middle[0],
  ];
  return [major, middle, minor];
}
