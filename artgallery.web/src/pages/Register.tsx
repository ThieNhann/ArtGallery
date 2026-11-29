import { register } from '../api/authApi';
import { AuthForm } from '../components/AuthForm';

export function Register() {
  return <AuthForm mode="register" submit={register} />;
}
