import { useNavigate } from "react-router-dom";
import LoginForm from "../components/auth/LoginForm";
import useSession from "../hooks/useSession";

export default function LoginPage() {
  const navigate = useNavigate();
  const session = useSession();

  async function handleLogin(apiKey: string) {
    await session.login(apiKey);
    navigate("/app", { replace: true });
  }

  return (
    <main className="login-page">
      <div className="login-page__grid" aria-hidden="true" />
      <LoginForm onSubmit={handleLogin} />
    </main>
  );
}
