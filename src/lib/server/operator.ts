import { timingSafeEqual } from 'node:crypto';

export type OperatorDecision = { allowed: true } | { allowed: false; reason: string; code: string };

/**
 * Server-side role check for every operator mutation.
 *
 * UI visibility is never the boundary: a direct API call must pass this too.
 * With no OPERATOR_TOKEN configured, every mutation is denied by default.
 */
export function checkOperator(request: Request): OperatorDecision {
  const expected = process.env.OPERATOR_TOKEN?.trim();
  if (!expected) {
    return {
      allowed: false,
      code: 'OPERATOR_TOKEN_NOT_CONFIGURED',
      reason:
        'No operator token is configured on the server. Set OPERATOR_TOKEN in the hosting secret store; operator mutations stay disabled until then.',
    };
  }
  const provided = request.headers.get('x-operator-token')?.trim();
  if (!provided) {
    return {
      allowed: false,
      code: 'OPERATOR_TOKEN_MISSING',
      reason: 'This action requires an authenticated operator session. The DEMO role selector does not grant server permissions.',
    };
  }
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  const equal = a.length === b.length && timingSafeEqual(a, b);
  return equal ? { allowed: true } : { allowed: false, code: 'OPERATOR_TOKEN_INVALID', reason: 'The operator token was rejected.' };
}

/** DEMO preview can never perform a deployment, regardless of role. */
export function deploymentBlockedReason(): string {
  return 'DEMO preview cannot invoke a deployment. Publishing requires an authenticated owner, a configured provider, a reviewed target and an explicit final Deploy action.';
}
