export interface ElementInfo {
  symbol: string;
  name: string;
  color: string;
  covalentRadius: number;
  vdwRadius: number;
}

const DEFAULT_COVALENT = 1.5;
const DEFAULT_VDW = 2.0;

type Row = [string, string, string, number?, number?];

/* ['H', 'Hydrogen', '#FFFFFF', 0.31, 1.2]
  ↑       ↑           ↑        ↑     ↑
symbol   name       colour  covalent  van der Waals
                      radius      radius
*/   
const ROWS: Row[] = [
  ['H', 'Hydrogen', '#FFFFFF', 0.31, 1.2],
  ['D', 'Deuterium', '#FFFFC0', 0.31, 1.2],
  ['He', 'Helium', '#D9FFFF', 0.28, 1.4],
  ['Li', 'Lithium', '#CC80FF', 1.28, 1.82],
  ['Be', 'Beryllium', '#C2FF00', 0.96, 1.53],
  ['B', 'Boron', '#FFB5B5', 0.84, 1.92],
  ['C', 'Carbon', '#909090', 0.76, 1.7],
  ['N', 'Nitrogen', '#3050F8', 0.71, 1.55],
  ['O', 'Oxygen', '#FF0D0D', 0.66, 1.52],
  ['F', 'Fluorine', '#90E050', 0.57, 1.47],
  ['Ne', 'Neon', '#B3E3F5', 0.58, 1.54],
  ['Na', 'Sodium', '#AB5CF2', 1.66, 2.27],
  ['Mg', 'Magnesium', '#8AFF00', 1.41, 1.73],
  ['Al', 'Aluminium', '#BFA6A6', 1.21, 1.84],
  ['Si', 'Silicon', '#F0C8A0', 1.11, 2.1],
  ['P', 'Phosphorus', '#FF8000', 1.07, 1.8],
  ['S', 'Sulfur', '#FFFF30', 1.05, 1.8],
  ['Cl', 'Chlorine', '#1FF01F', 1.02, 1.75],
  ['Ar', 'Argon', '#80D1E3', 1.06, 1.88],
  ['K', 'Potassium', '#8F40D4', 2.03, 2.75],
  ['Ca', 'Calcium', '#3DFF00', 1.76, 2.31],
  ['Sc', 'Scandium', '#E6E6E6', 1.7, 2.11],
  ['Ti', 'Titanium', '#BFC2C7', 1.6],
  ['V', 'Vanadium', '#A6A6AB', 1.53],
  ['Cr', 'Chromium', '#8A99C7', 1.39],
  ['Mn', 'Manganese', '#9C7AC7', 1.39],
  ['Fe', 'Iron', '#E06633', 1.32],
  ['Co', 'Cobalt', '#F090A0', 1.26],
  ['Ni', 'Nickel', '#50D050', 1.24, 1.63],
  ['Cu', 'Copper', '#C88033', 1.32, 1.4],
  ['Zn', 'Zinc', '#7D80B0', 1.22, 1.39],
  ['Ga', 'Gallium', '#C28F8F', 1.22, 1.87],
  ['Ge', 'Germanium', '#668F8F', 1.2, 2.11],
  ['As', 'Arsenic', '#BD80E3', 1.19, 1.85],
  ['Se', 'Selenium', '#FFA100', 1.2, 1.9],
  ['Br', 'Bromine', '#A62929', 1.2, 1.85],
  ['Kr', 'Krypton', '#5CB8D1', 1.16, 2.02],
  ['Rb', 'Rubidium', '#702EB0', 2.2, 3.03],
  ['Sr', 'Strontium', '#00FF00', 1.95, 2.49],
  ['Y', 'Yttrium', '#94FFFF', 1.9],
  ['Zr', 'Zirconium', '#94E0E0', 1.75],
  ['Nb', 'Niobium', '#73C2C9', 1.64],
  ['Mo', 'Molybdenum', '#54B5B5', 1.54],
  ['Tc', 'Technetium', '#3B9E9E', 1.47],
  ['Ru', 'Ruthenium', '#248F8F', 1.46],
  ['Rh', 'Rhodium', '#0A7D8C', 1.42],
  ['Pd', 'Palladium', '#006985', 1.39, 1.63],
  ['Ag', 'Silver', '#C0C0C0', 1.45, 1.72],
  ['Cd', 'Cadmium', '#FFD98F', 1.44, 1.58],
  ['In', 'Indium', '#A67573', 1.42, 1.93],
  ['Sn', 'Tin', '#668080', 1.39, 2.17],
  ['Sb', 'Antimony', '#9E63B5', 1.39, 2.06],
  ['Te', 'Tellurium', '#D47A00', 1.38, 2.06],
  ['I', 'Iodine', '#940094', 1.39, 1.98],
  ['Xe', 'Xenon', '#429EB0', 1.4, 2.16],
  ['Cs', 'Caesium', '#57178F', 2.44, 3.43],
  ['Ba', 'Barium', '#00C900', 2.15, 2.68],
  ['La', 'Lanthanum', '#70D4FF', 2.07],
  ['Ce', 'Cerium', '#FFFFC7', 2.04],
  ['Pr', 'Praseodymium', '#D9FFC7', 2.03],
  ['Nd', 'Neodymium', '#C7FFC7', 2.01],
  ['Pm', 'Promethium', '#A3FFC7', 1.99],
  ['Sm', 'Samarium', '#8FFFC7', 1.98],
  ['Eu', 'Europium', '#61FFC7', 1.98],
  ['Gd', 'Gadolinium', '#45FFC7', 1.96],
  ['Tb', 'Terbium', '#30FFC7', 1.94],
  ['Dy', 'Dysprosium', '#1FFFC7', 1.92],
  ['Ho', 'Holmium', '#00FF9C', 1.92],
  ['Er', 'Erbium', '#00E675', 1.89],
  ['Tm', 'Thulium', '#00D452', 1.9],
  ['Yb', 'Ytterbium', '#00BF38', 1.87],
  ['Lu', 'Lutetium', '#00AB24', 1.87],
  ['Hf', 'Hafnium', '#4DC2FF', 1.75],
  ['Ta', 'Tantalum', '#4DA6FF', 1.7],
  ['W', 'Tungsten', '#2194D6', 1.62],
  ['Re', 'Rhenium', '#267DAB', 1.51],
  ['Os', 'Osmium', '#266696', 1.44],
  ['Ir', 'Iridium', '#175487', 1.41],
  ['Pt', 'Platinum', '#D0D0E0', 1.36, 1.75],
  ['Au', 'Gold', '#FFD123', 1.36, 1.66],
  ['Hg', 'Mercury', '#B8B8D0', 1.32, 1.55],
  ['Tl', 'Thallium', '#A6544D', 1.45, 1.96],
  ['Pb', 'Lead', '#575961', 1.46, 2.02],
  ['Bi', 'Bismuth', '#9E4FB5', 1.48, 2.07],
  ['Po', 'Polonium', '#AB5C00', 1.4, 1.97],
  ['At', 'Astatine', '#754F45', 1.5, 2.02],
  ['Rn', 'Radon', '#428296', 1.5, 2.2],
  ['Fr', 'Francium', '#420066', 2.6, 3.48],
  ['Ra', 'Radium', '#007D00', 2.21, 2.83],
  ['Ac', 'Actinium', '#70ABFA', 2.15],
  ['Th', 'Thorium', '#00BAFF', 2.06],
  ['Pa', 'Protactinium', '#00A1FF', 2.0],
  ['U', 'Uranium', '#008FFF', 1.96, 1.86],
  ['Np', 'Neptunium', '#0080FF', 1.9],
  ['Pu', 'Plutonium', '#006BFF', 1.87],
  ['Am', 'Americium', '#545CF2', 1.8],
  ['Cm', 'Curium', '#785CE3', 1.69],
  ['Bk', 'Berkelium', '#8A4FE3'],
  ['Cf', 'Californium', '#A136D4'],
  ['Es', 'Einsteinium', '#B31FD4'],
  ['Fm', 'Fermium', '#B31FBA'],
  ['Md', 'Mendelevium', '#B30DA6'],
  ['No', 'Nobelium', '#BD0D87'],
  ['Lr', 'Lawrencium', '#C70066'],
  ['Rf', 'Rutherfordium', '#CC0059'],
  ['Db', 'Dubnium', '#D1004F'],
  ['Sg', 'Seaborgium', '#D90045'],
  ['Bh', 'Bohrium', '#E00038'],
  ['Hs', 'Hassium', '#E6002E'],
  ['Mt', 'Meitnerium', '#EB0026'],
];

export const UNKNOWN_ELEMENT: ElementInfo = {
  symbol: 'X',
  name: 'Unknown element',
  color: '#FF1493',
  covalentRadius: DEFAULT_COVALENT,
  vdwRadius: DEFAULT_VDW,
};

const ELEMENTS = new Map<string, ElementInfo>(
  ROWS.map(([symbol, name, color, covalentRadius, vdwRadius]) => [
    symbol.toUpperCase(),
    {
      symbol,
      name,
      color,
      covalentRadius: covalentRadius ?? DEFAULT_COVALENT,
      vdwRadius: vdwRadius ?? DEFAULT_VDW,
    },
  ]),
);

export function getElement(symbol: string): ElementInfo {
  return ELEMENTS.get(symbol.trim().toUpperCase()) ?? UNKNOWN_ELEMENT;
}

export function isKnownElement(symbol: string): boolean {
  return ELEMENTS.has(symbol.trim().toUpperCase());
}
