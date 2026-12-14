import Link from "next/link";
import { AuthForm } from "@/components/futgestor/auth-form";
import { login } from "../actions";
export default function LoginPage() { return <><AuthForm title="Boas-vindas" subtitle="Acesse seu perfil já cadastrado para confirmar presença no BAVI." action={login} fields={[{ name: "email", label: "E-mail", type: "email", placeholder: "voce@email.com" }, { name: "password", label: "Senha", type: "password", placeholder: "••••••••" }]} submit="Entrar"/><Link href="/recuperar-senha" className="mt-4 block text-center text-sm text-[var(--muted)]">Esqueci minha senha</Link></>; }
