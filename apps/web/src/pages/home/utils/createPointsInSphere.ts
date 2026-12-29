export const createPointsInSphere = (count: number, radius: number): Float32Array => {
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const r = radius * Math.cbrt(Math.random());
    const cosTheta = 2 * Math.random() - 1;
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    const phi = Math.random() * Math.PI * 2;
    const offset = i * 3;

    positions[offset] = r * sinTheta * Math.cos(phi);
    positions[offset + 1] = r * sinTheta * Math.sin(phi);
    positions[offset + 2] = r * cosTheta;
  }

  return positions;
};
