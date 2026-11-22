export type LigandErrorKind =
  | 'offline'
  | 'unreachable'
  | 'timeout'
  | 'not-found'
  | 'server'
  | 'parse'
  | 'no-coordinates'
  | 'too-large'
  | 'invalid-id'
  | 'cancelled'
  | 'unknown';

export class LigandLoadError extends Error {
  readonly kind: LigandErrorKind;
  readonly status?: number;
  readonly detail?: string;

  constructor(kind: LigandErrorKind, options: { status?: number; detail?: string } = {}) {
    super(options.detail ? `${kind}: ${options.detail}` : kind);
    this.name = 'LigandLoadError';
    this.kind = kind;
    this.status = options.status;
    this.detail = options.detail;
  }

  get isRetryable(): boolean {
    return (
      this.kind === 'offline' ||
      this.kind === 'unreachable' ||
      this.kind === 'timeout' ||
      this.kind === 'server' ||
      this.kind === 'unknown'
    );
  }
}

export function toLigandLoadError(error: unknown): LigandLoadError {
  if (error instanceof LigandLoadError) return error;
  return new LigandLoadError('unknown', { detail: error instanceof Error ? error.message : String(error) });
}
