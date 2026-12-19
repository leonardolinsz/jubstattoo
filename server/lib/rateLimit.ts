export const LOGIN_MAX_FAILURES = 5
export const LOGIN_WINDOW_MINUTES = 15

// Regra pura: bloqueia quando já há LOGIN_MAX_FAILURES falhas dentro da janela.
export function shouldBlockLogin(failuresInWindow: number): boolean {
  return failuresInWindow >= LOGIN_MAX_FAILURES
}
