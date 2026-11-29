import axios from 'axios';

interface ProblemDetails {
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

function firstValidationMessage(problem: ProblemDetails): string | null {
  const messages = Object.values(problem.errors ?? {})
    .flat()
    .map((message) => message.trim())
    .filter(Boolean);
  return messages[0] ?? null;
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError<ProblemDetails>(error)) return fallback;
  if (error.code === 'ECONNABORTED') return 'The gallery took too long to respond.';
  if (!error.response) return 'The gallery could not be reached.';

  const problem = error.response.data;
  if (typeof problem === 'object' && problem !== null) {
    return firstValidationMessage(problem) ?? problem.detail ?? problem.title ?? fallback;
  }

  if (error.response.status >= 500) return 'The gallery had a problem handling the request.';
  return fallback;
}
