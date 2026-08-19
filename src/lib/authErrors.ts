interface AuthErrorCandidate {
  code?: string | null;
  message?: string | null;
  status?: number | null;
}

export type AuthErrorContext = 'sign_in' | 'sign_up' | 'reset_password' | 'resend_verification';

function asAuthErrorCandidate(error: unknown): AuthErrorCandidate {
  if (!error || typeof error !== 'object') {
    return {};
  }

  const candidate = error as AuthErrorCandidate;

  return {
    code: candidate.code ?? null,
    message: candidate.message ?? null,
    status: candidate.status ?? null,
  };
}

export function getAuthErrorMessage(error: unknown, context: AuthErrorContext): string {
  const candidate = asAuthErrorCandidate(error);
  const normalizedMessage = candidate.message?.toLowerCase() ?? '';

  if (candidate.code === 'over_email_send_rate_limit' || candidate.status === 429) {
    switch (context) {
      case 'sign_up':
        return 'Too many verification emails were requested recently. Wait a minute before trying again. If this account already exists, use sign in instead.';
      case 'reset_password':
        return 'Too many reset emails were requested recently. Wait a minute before trying again.';
      case 'resend_verification':
        return 'Too many verification emails were requested recently. Wait a minute before resending.';
      case 'sign_in':
      default:
        return 'Too many auth attempts happened recently. Wait a minute, then try again.';
    }
  }

  if (candidate.code === 'email_address_invalid') {
    return 'Use a real email address from a supported domain.';
  }

  if (
    normalizedMessage.includes('error sending confirmation email') ||
    normalizedMessage.includes('error sending magic link email') ||
    normalizedMessage.includes('smtp')
  ) {
    return 'Email delivery is not fully configured right now. Finish the SMTP2GO setup and try again.';
  }

  return candidate.message ?? 'Please try again.';
}
