import LoginForm from "./LoginForm";

export default function AdminLoginPage() {
    return (
        <main className="split-page">
            <header><h1 className="display-title">Admin <strong>Login</strong></h1></header>
            <LoginForm />
        </main>
    );
}