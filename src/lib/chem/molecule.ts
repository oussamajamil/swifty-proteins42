import type { ElementInfo } from './elements';

export type BondOrder = 1 | 2 | 3;

export interface Atom {
  id: string;
  element: ElementInfo;
  x: number;
  y: number;
  z: number;
  charge: number;
  aromatic: boolean;
}

export interface Bond {
  a: number;
  b: number;
  order: BondOrder;
  aromatic: boolean;
}

export interface Ligand {
  id: string;
  name: string;
  formula: string | null;
  formulaWeight: number | null;
  atoms: Atom[];
  bonds: Bond[];
  coordinates: 'ideal' | 'experimental';
}

const SUBSCRIPT_DIGITS = '₀₁₂₃₄₅₆₇₈₉';

export function formatFormula(formula: string): string {
  return formula
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.replace(/\d/g, (digit) => SUBSCRIPT_DIGITS[Number(digit)]))
    .join('');
}

export function countNeighbours(ligand: Ligand): Uint16Array {
  const counts = new Uint16Array(ligand.atoms.length);
  for (const bond of ligand.bonds) {
    counts[bond.a]++;
    counts[bond.b]++;
  }
  return counts;
}
