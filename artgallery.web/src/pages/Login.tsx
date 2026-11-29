import { login } from '../api/authApi';
import { AuthForm } from '../components/AuthForm';

export function Login() {
  return <AuthForm mode="login" submit={login} />;
}
