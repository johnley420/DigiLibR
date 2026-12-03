import { useState } from 'react';
import { ArrowRight, Check, CircleHelp, ExternalLink, GraduationCap, LibraryBig, ShieldCheck } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { Brand, AcademicSeal } from '../../components/brand/Brand';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { LoginForm } from './LoginForm';
import { roleLabels } from '../../utils/roles';
import { useAuth } from '../../hooks/useAuth';
import type { Role } from '../../types/auth';

const portalContent = {
  student: { eyebrow: 'For the curious minds', title: 'Welcome, researcher.', description: 'Your next discovery is just a sign-in away.', icon: GraduationCap, action: 'Sign in to your library' },
  admin: { eyebrow: 'For the knowledge keepers', title: 'Welcome back, Admin.', description: 'Help good ideas reach the next generation.', icon: LibraryBig, action: 'Continue to verification' },
  superadmin: { eyebrow: 'For the community leaders', title: 'A shared vision starts here.', description: 'Oversee a trusted community of research.', icon: ShieldCheck, action: 'Continue to verification' },
};

export default function LoginPage({ role }: { role: Role }) {
  const [helpOpen, setHelpOpen] = useState(false);
  const { status, refresh, user } = useAuth();
  const details = portalContent[role];
  const Icon = details.icon;
  if (user && status === 'authenticated') return <Navigate to={`/${user.role}/dashboard`} replace />;

  return (
    <div className="login-page">
      <a href="#login-form" className="skip-link">Skip to sign-in form</a>
      <div className="campus-background" aria-hidden="true" />
      <div className="campus-overlay" aria-hidden="true" />
      <header className="relative z-10 shrink-0 px-6 py-4 sm:px-10 lg:px-14 lg:py-5">
        <Link to="/student/login" aria-label="DigiLibR home" className="inline-block"><Brand light /></Link>
      </header>

      <main className="login-main relative z-10">
        <section className="login-story animate-page-in" aria-label="DigiLibR, the Digital Library for Research of Calinan National Highschool">
          <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-cream/25 bg-cream/5 px-3.5 py-2 text-[9px] font-medium uppercase tracking-[0.18em] text-cream/90"><span className="size-1.5 rounded-full bg-cream" />Calinan National Highschool</div>
          <h1 className="font-display text-[clamp(3.2rem,5.6vw,5.6rem)] leading-[0.95] tracking-[-0.045em] text-white">DigiLib<em className="font-normal text-cream">R</em></h1>
          <p className="mt-4 font-display text-[clamp(1.15rem,1.9vw,1.6rem)] italic leading-tight text-cream/90">Digital Library for Research</p>
          <div className="my-7 h-px w-12 bg-cream/65" />
          <figure className="max-w-[330px]">
            <blockquote className="font-display text-[19px] italic leading-[1.75] text-white/90">
              Research is seeing what everybody else has seen and thinking what nobody else has thought.
            </blockquote>
            <figcaption className="mt-5 flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-cream/80">
              <span className="h-px w-6 bg-cream/45" />Albert Szent-Görgyi
            </figcaption>
          </figure>
        </section>

        <div className="login-seal-column">
          <AcademicSeal />
          <div className="member-plaque">
            <p className="member-class">12-STEM 1 · S.Y. 2026–2027</p>
            <p className="member-names">Abayon · Lopez · Manaois · Patalinghug · Carpenteros · Darunday · Tobias · Adatan</p>
          </div>
        </div>

        <section id="login-form" tabIndex={-1} className="login-card animate-page-in outline-none" aria-labelledby="login-heading">
          <div className="mb-6 flex items-center justify-between"><span className="grid size-11 place-items-center rounded-xl border border-green/10 bg-sage text-green"><Icon size={24} strokeWidth={1.5} /></span><span className="rounded-full border border-green/15 px-3 py-1.5 text-[10px] font-semibold text-green">{roleLabels[role]} portal</span></div>
          <p className="eyebrow text-[9px]">{details.eyebrow}</p>
          <h2 id="login-heading" className="mt-2.5 font-display text-[29px] leading-tight tracking-tight text-green-deep">{details.title}</h2>
          <p className="mt-3 text-xs leading-6 text-muted">{details.description}</p>

          <LoginForm key={role} role={role} action={details.action} />

          <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-line pt-4 text-[11px] text-muted"><span>Need access?</span><button type="button" onClick={() => setHelpOpen(true)} className="font-semibold text-green underline-offset-4 hover:underline">Contact your school<ArrowRight size={12} className="ml-1 inline" /></button></div>
          {import.meta.env.DEV && <Link to={`/preview/${role}/dashboard`} className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-muted underline decoration-line underline-offset-4 hover:text-green">Preview the workspace layout<ExternalLink size={11} /></Link>}
        </section>
      </main>

      <footer className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-4 px-6 pb-4 pt-2 text-[10px] text-white/64 sm:px-10 lg:px-14">
        <p>© {new Date().getFullYear()} DigiLibR · Digital Library for Research · Calinan National Highschool</p>
        <div className="flex flex-wrap items-center gap-5"><span className="hidden items-center gap-1.5 sm:flex"><ShieldCheck size={13} />Role-based access</span>
          {status === 'anonymous' || status === 'authenticated' ? <span className="flex items-center gap-1.5"><Check size={12} />API connected</span> : status === 'loading' ? <span>Connecting to API…</span> : <button onClick={refresh} className="underline underline-offset-4">API unavailable · Retry</button>}
          <button className="flex items-center gap-1.5 hover:text-cream" type="button" onClick={() => setHelpOpen(true)}><CircleHelp size={13} />Help & access</button>
        </div>
      </footer>
      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="Access to your research community">
        <div className="space-y-5 p-6 text-sm leading-7 text-muted">
          <p><strong className="text-green">Students:</strong> Your Admin or Super Admin must create your account. Your registered full name and LRN will be required to sign in.</p>
          <p><strong className="text-green">Admins:</strong> Ask your Super Admin for an account. Sign-in will require your email, password, and full-name verification.</p>
          <p><strong className="text-green">Super Admin:</strong> Credentials and the verification code are configured privately on the server.</p>
          <p className="rounded-xl bg-sage p-4 text-xs">Use only the account assigned to you by your school. If your details do not match or your account is suspended, contact your administrator for help.</p>
          <Button onClick={() => setHelpOpen(false)} className="w-full">Got it</Button>
        </div>
      </Modal>
    </div>
  );
}
