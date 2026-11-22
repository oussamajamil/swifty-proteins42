/**
 * Minimal, dependency-free parser for the CIF / mmCIF text format (CIF 1.1 syntax).
 *
 * It understands everything the RCSB Chemical Component Dictionary files use:
 * - `data_<name>` block headers
 * - single `_category.field value` pairs
 * - `loop_` tables
 * - single- and double-quoted values (`"O5'"`, `'C1"'`)
 * - multi-line text fields delimited by `;` at the start of a line
 * - `#` comments, and `?` / `.` for unknown / not-applicable values (returned as `null`)
 *
 * The parser is intentionally strict: malformed input throws `CifSyntaxError` instead of
 * silently producing a half-parsed structure.
 */

export class CifSyntaxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CifSyntaxError';
  }
}

interface Token {
  value: string;
  /** Quoted values and text fields are always data, never keywords or tags. */
  quoted: boolean;
}

/** One CIF category (e.g. `_chem_comp_atom`), stored as a column-indexed table. */
export class CifTable {
  readonly name: string;
  readonly fields: string[] = [];
  readonly rows: (string | null)[][] = [];
  private readonly fieldIndex = new Map<string, number>();

  constructor(name: string) {
    this.name = name;
  }

  get rowCount(): number {
    return this.rows.length;
  }

  hasField(field: string): boolean {
    return this.fieldIndex.has(field.toLowerCase());
  }

  /** Returns the value of `field` in `row`, or `null` when unknown, missing or absent. */
  get(row: number, field: string): string | null {
    const column = this.fieldIndex.get(field.toLowerCase());
    if (column === undefined) return null;
    return this.rows[row]?.[column] ?? null;
  }

  /** @internal */
  addField(field: string): number {
    const key = field.toLowerCase();
    const existing = this.fieldIndex.get(key);
    if (existing !== undefined) return existing;
    this.fields.push(field);
    this.fieldIndex.set(key, this.fields.length - 1);
    return this.fields.length - 1;
  }
}

export interface CifDataBlock {
  name: string;
  tables: Map<string, CifTable>;
}

const MAX_ERROR_SNIPPET = 24;

function snippet(value: string): string {
  return value.length > MAX_ERROR_SNIPPET ? `${value.slice(0, MAX_ERROR_SNIPPET)}…` : value;
}

function tokenizeLine(line: string, lineNumber: number, out: Token[]): void {
  const length = line.length;
  let position = 0;

  while (position < length) {
    const char = line[position];

    if (char === ' ' || char === '\t') {
      position++;
      continue;
    }

    // A '#' at the start of a token begins a comment that runs to the end of the line.
    if (char === '#') return;

    if (char === "'" || char === '"') {
      // CIF 1.1: a quoted value ends at the matching quote *followed by whitespace or EOL*,
      // so values like 'O5'' or "C1"" with embedded quotes are legal.
      let end = position + 1;
      while (end < length) {
        if (line[end] === char && (end + 1 === length || line[end + 1] === ' ' || line[end + 1] === '\t')) {
          break;
        }
        end++;
      }
      if (end >= length) {
        throw new CifSyntaxError(`Unterminated quoted value on line ${lineNumber}`);
      }
      out.push({ value: line.slice(position + 1, end), quoted: true });
      position = end + 1;
      continue;
    }

    let end = position;
    while (end < length && line[end] !== ' ' && line[end] !== '\t') end++;
    out.push({ value: line.slice(position, end), quoted: false });
    position = end;
  }
}

function tokenize(text: string): Token[] {
  const lines = text.split(/\r\n|\r|\n/);
  const tokens: Token[] = [];

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];

    if (line.startsWith(';')) {
      // Multi-line text field: everything up to the next line that starts with ';'.
      const startLine = index + 1;
      const parts = [line.slice(1)];
      index++;
      while (index < lines.length && !lines[index].startsWith(';')) {
        parts.push(lines[index]);
        index++;
      }
      if (index >= lines.length) {
        throw new CifSyntaxError(`Unterminated text field starting on line ${startLine}`);
      }
      tokens.push({ value: parts.join('\n').trim(), quoted: true });
      // Anything after the closing ';' on the same line is regular content.
      tokenizeLine(lines[index].slice(1), index + 1, tokens);
      continue;
    }

    tokenizeLine(line, index + 1, tokens);
  }

  return tokens;
}

function isTag(token: Token): boolean {
  return !token.quoted && token.value.startsWith('_');
}

function isKeyword(token: Token, keyword: string): boolean {
  return !token.quoted && token.value.toLowerCase().startsWith(keyword);
}

/** Tokens that terminate a list of loop values. */
function isReserved(token: Token): boolean {
  return (
    isTag(token) ||
    isKeyword(token, 'loop_') ||
    isKeyword(token, 'data_') ||
    isKeyword(token, 'save_') ||
    isKeyword(token, 'global_') ||
    isKeyword(token, 'stop_')
  );
}

/** `?` (unknown) and `.` (not applicable) are null markers only when unquoted. */
function toValue(token: Token): string | null {
  if (!token.quoted && (token.value === '?' || token.value === '.')) return null;
  return token.value;
}

/** Splits `_chem_comp_atom.atom_id` into [`_chem_comp_atom`, `atom_id`]. */
function splitTag(tag: string): [string, string] {
  const dot = tag.indexOf('.');
  if (dot === -1) return [tag.toLowerCase(), ''];
  return [tag.slice(0, dot).toLowerCase(), tag.slice(dot + 1)];
}

function getOrCreateTable(block: CifDataBlock, name: string): CifTable {
  let table = block.tables.get(name);
  if (!table) {
    table = new CifTable(name);
    block.tables.set(name, table);
  }
  return table;
}

/** Parses CIF text into data blocks. Throws `CifSyntaxError` on malformed input. */
export function parseCif(text: string): CifDataBlock[] {
  const tokens = tokenize(text);
  const blocks: CifDataBlock[] = [];
  let block: CifDataBlock | null = null;
  let index = 0;

  while (index < tokens.length) {
    const token = tokens[index];

    if (isKeyword(token, 'data_')) {
      block = { name: token.value.slice(5), tables: new Map() };
      blocks.push(block);
      index++;
      continue;
    }

    if (!block) {
      throw new CifSyntaxError(`Expected a data_ block header, found "${snippet(token.value)}"`);
    }

    if (isKeyword(token, 'loop_')) {
      index++;
      const tags: string[] = [];
      while (index < tokens.length && isTag(tokens[index])) {
        tags.push(tokens[index].value);
        index++;
      }
      if (tags.length === 0) throw new CifSyntaxError('loop_ without any column tags');

      const [category] = splitTag(tags[0]);
      const table = getOrCreateTable(block, category);
      const columns = tags.map((tag) => {
        const [tagCategory, field] = splitTag(tag);
        if (tagCategory !== category) {
          throw new CifSyntaxError(`loop_ mixes categories ${category} and ${tagCategory}`);
        }
        return table.addField(field);
      });

      const values: (string | null)[] = [];
      while (index < tokens.length && !isReserved(tokens[index])) {
        values.push(toValue(tokens[index]));
        index++;
      }
      if (values.length % tags.length !== 0) {
        throw new CifSyntaxError(`loop_ ${category} has ${values.length} values for ${tags.length} columns`);
      }

      for (let offset = 0; offset < values.length; offset += tags.length) {
        const row: (string | null)[] = new Array(table.fields.length).fill(null);
        for (let column = 0; column < tags.length; column++) {
          row[columns[column]] = values[offset + column];
        }
        table.rows.push(row);
      }
      continue;
    }

    if (isTag(token)) {
      const valueToken = tokens[index + 1];
      if (!valueToken || isReserved(valueToken)) {
        throw new CifSyntaxError(`Missing value for ${snippet(token.value)}`);
      }
      const [category, field] = splitTag(token.value);
      const table = getOrCreateTable(block, category);
      const column = table.addField(field);
      if (table.rows.length === 0) table.rows.push([]);
      table.rows[0][column] = toValue(valueToken);
      index += 2;
      continue;
    }

    if (isKeyword(token, 'save_') || isKeyword(token, 'global_') || isKeyword(token, 'stop_')) {
      // Save frames and STAR keywords are not used by ligand files; skip them.
      index++;
      continue;
    }

    throw new CifSyntaxError(`Unexpected value "${snippet(token.value)}"`);
  }

  return blocks;
}
