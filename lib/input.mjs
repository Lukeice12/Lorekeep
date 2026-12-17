export class InputError extends Error {
  constructor(message, status = 400, revision) {
    super(message);
    this.status = status;
    this.revision = revision;
  }
}

export function check(condition, message, status) {
  if (!condition) throw new InputError(message, status);
}
