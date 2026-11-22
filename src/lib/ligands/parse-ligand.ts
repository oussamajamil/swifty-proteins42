import { getElement, type ElementInfo } from '@/lib/chem/elements';
import type { Atom, Bond, BondOrder, Ligand } from '@/lib/chem/molecule';
import { CifSyntaxError, parseCif } from '@/lib/cif/cif-parser';

import { LigandLoadError } from './ligand-error';

export const MAX_ATOMS = 3000;
const MAX_ABS_COORDINATE = 10_000;

type Vec3 = [number, number, number];

interface CoordinateSet {
  fields: [string, string, string];
  label: Ligand['coordinates'];
}

const COORDINATE_SETS: CoordinateSet[] = [
  { fields: ['pdbx_model_Cartn_x_ideal', 'pdbx_model_Cartn_y_ideal', 'pdbx_model_Cartn_z_ideal'], label: 'ideal' },
  { fields: ['model_Cartn_x', 'model_Cartn_y', 'model_Cartn_z'], label: 'experimental' },
];

interface RawAtom {
  id: string;
  element: ElementInfo;
  charge: number;
  aromatic: boolean;
  positions: (Vec3 | null)[];
}

interface RawBond {
  first: string;
  second: string;
  order: BondOrder;
  aromatic: boolean;
}

function parseError(detail: string): LigandLoadError {
  return new LigandLoadError('parse', { detail });
}

function readNumber(value: string | null): number | null {
  if (value === null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toBondOrder(valueOrder: string | null): { order: BondOrder; aromatic: boolean } {
  switch (valueOrder?.toUpperCase()) {
    case 'DOUB':
      return { order: 2, aromatic: false };
    case 'TRIP':
    case 'QUAD':
      return { order: 3, aromatic: false };
    case 'AROM':
      return { order: 1, aromatic: true };
    default:
      return { order: 1, aromatic: false };
  }
}

function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function isPlausibleBond(a: RawAtom, b: RawAtom, length: number): boolean {
  return length <= Math.max(3, 1.5 * (a.element.covalentRadius + b.element.covalentRadius));
}

function chooseCoordinateSet(atoms: RawAtom[], bonds: RawBond[]): number | null {
  const byId = new Map(atoms.map((atom) => [atom.id, atom]));
  let best: number | null = null;
  let bestScore = 0;

  COORDINATE_SETS.forEach((_, set) => {
    const placed = atoms.filter((atom) => atom.positions[set]).length;
    if (placed === 0) return;
    let implausible = 0;
    for (const bond of bonds) {
      const a = byId.get(bond.first);
      const b = byId.get(bond.second);
      const pa = a?.positions[set];
      const pb = b?.positions[set];
      if (a && b && pa && pb && !isPlausibleBond(a, b, distance(pa, pb))) implausible++;
    }
    const score = placed - 2 * implausible;
    if (score > bestScore) {
      best = set;
      bestScore = score;
    }
  });
  return best;
}

/**
 * Converts the text of an RCSB ligand `.cif` file into a validated `Ligand`.
 * Network data is untrusted, so every value is checked before it reaches the renderer.
 *
 * @throws LigandLoadError of kind `parse`, `no-coordinates` or `too-large`.
 */
export function parseLigand(text: string, expectedId: string): Ligand {
  let blocks;
  try {
    blocks = parseCif(text);
  } catch (error) {
    if (error instanceof CifSyntaxError) throw parseError(error.message);
    throw error;
  }

  const block = blocks.find((candidate) => candidate.name.toUpperCase() === expectedId.toUpperCase());
  if (!block) {
    throw parseError(`No data_${expectedId} block (found ${blocks.map((b) => b.name).join(', ') || 'none'})`);
  }

  const component = block.tables.get('_chem_comp');
  const atomTable = block.tables.get('_chem_comp_atom');
  if (!atomTable || atomTable.rowCount === 0) {
    if (component) throw new LigandLoadError('no-coordinates', { detail: 'Component has no atoms' });
    throw parseError('No _chem_comp_atom records');
  }
  if (!atomTable.hasField('atom_id') || !atomTable.hasField('type_symbol')) {
    throw parseError('Atom records are missing atom_id or type_symbol');
  }
  if (atomTable.rowCount > MAX_ATOMS) {
    throw new LigandLoadError('too-large', { detail: `${atomTable.rowCount} atoms` });
  }

  const rawAtoms: RawAtom[] = [];
  const knownIds = new Set<string>();
  for (let row = 0; row < atomTable.rowCount; row++) {
    const id = atomTable.get(row, 'atom_id');
    const symbol = atomTable.get(row, 'type_symbol');
    if (!id || !symbol) throw parseError(`Atom row ${row} has no name or element`);
    if (knownIds.has(id)) throw parseError(`Duplicate atom name ${id}`);
    knownIds.add(id);

    const positions = COORDINATE_SETS.map(({ fields }): Vec3 | null => {
      const values = fields.map((field) => readNumber(atomTable.get(row, field)));
      if (values.some((value) => value === null)) return null;
      if (values.some((value) => Math.abs(value as number) > MAX_ABS_COORDINATE)) {
        throw parseError(`Coordinate out of range for atom ${id}`);
      }
      return values as Vec3;
    });

    rawAtoms.push({
      id,
      element: getElement(symbol),
      charge: readNumber(atomTable.get(row, 'charge')) ?? 0,
      aromatic: atomTable.get(row, 'pdbx_aromatic_flag')?.toUpperCase() === 'Y',
      positions,
    });
  }

  const rawBonds: RawBond[] = [];
  const bondTable = block.tables.get('_chem_comp_bond');
  if (bondTable) {
    for (let row = 0; row < bondTable.rowCount; row++) {
      const first = bondTable.get(row, 'atom_id_1');
      const second = bondTable.get(row, 'atom_id_2');
      if (!first || !second) throw parseError(`Bond row ${row} is incomplete`);
      const { order, aromatic } = toBondOrder(bondTable.get(row, 'value_order'));
      rawBonds.push({
        first,
        second,
        order,
        aromatic: aromatic || bondTable.get(row, 'pdbx_aromatic_flag')?.toUpperCase() === 'Y',
      });
    }
  }

  const set = chooseCoordinateSet(rawAtoms, rawBonds);
  if (set === null) throw new LigandLoadError('no-coordinates');

  const atoms: Atom[] = [];
  const indexById = new Map<string, number>();
  for (const raw of rawAtoms) {
    const position = raw.positions[set];
    if (!position) continue;
    indexById.set(raw.id, atoms.length);
    atoms.push({
      id: raw.id,
      element: raw.element,
      x: position[0],
      y: position[1],
      z: position[2],
      charge: raw.charge,
      aromatic: raw.aromatic,
    });
  }

  const bonds: Bond[] = [];
  const seen = new Set<string>();
  for (const raw of rawBonds) {
    const a = indexById.get(raw.first);
    const b = indexById.get(raw.second);
    if (a === undefined || b === undefined || a === b) continue;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (seen.has(key)) continue;
    seen.add(key);
    bonds.push({ a, b, order: raw.order, aromatic: raw.aromatic });
  }

  return {
    id: block.name.toUpperCase(),
    name: component?.get(0, 'name') ?? block.name,
    formula: component?.get(0, 'formula') ?? null,
    formulaWeight: readNumber(component?.get(0, 'formula_weight') ?? null),
    atoms,
    bonds,
    coordinates: COORDINATE_SETS[set].label,
  };
}
