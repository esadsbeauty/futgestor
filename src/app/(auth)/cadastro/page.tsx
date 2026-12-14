import Link from "next/link";
export default function SignupPage() {
  return (
    <section className="card p-6 text-center sm:p-8">
      <h1 className="text-2xl font-black">Novos cadastros temporariamente suspensos</h1>
      <p className="mt-3 text-sm text-[var(--muted)]">Para o BAVI, apenas participantes já cadastrados podem confirmar presença. Se você já possui acesso, entre normalmente. Se esqueceu a senha, recupere seu acesso.</p>
      <div className="mt-6 flex flex-col gap-3">
        <Link href="/login" className="rounded-xl bg-[var(--brand)] px-5 py-3 font-bold text-[#01111d]">Entrar no meu perfil</Link>
        <Link href="/recuperar-senha" className="rounded-xl border border-[var(--border)] px-5 py-3 font-bold">Recuperar senha</Link>
      </div>
    </section>
  );
}
