import { ArrowLeft, ShieldAlert, Unplug } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '../../components/brand/Brand';
import { Button } from '../../components/ui/Button';

const errors = {
  '404': { title: 'This page is off the shelf.', text: 'The page you’re looking for may have moved, or the address may be incorrect.' },
  '401': { title: 'Let’s get you signed in.', text: 'Please sign in through your role’s portal to access this workspace.' },
  '403': { title: 'A different workspace awaits.', text: 'Your account does not have permission to access this page. Use the portal assigned to your role.' },
  '500': { title: 'A brief pause in discovery.', text: 'We couldn’t connect to your workspace. Please try again in a moment.' },
};

export default function ErrorPage({ code = '404', message, onRetry }: { code?: keyof typeof errors; message?: string; onRetry?: () => void }) {
  const content = errors[code];
  return (
    <main className="grid min-h-dvh place-items-center bg-paper p-6">
      <div className="w-full max-w-lg text-center"><div className="mb-14 flex justify-center"><Brand /></div>
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-sage text-green">{code === '500' ? <Unplug size={28} /> : <ShieldAlert size={28} strokeWidth={1.5} />}</span>
        <p className="eyebrow mt-7">{code === '500' ? 'Connection unavailable' : `Error ${code}`}</p>
        <h1 className="mt-3 font-display text-3xl text-ink">{content.title}</h1>
        <p className="mt-4 text-sm leading-7 text-muted">{message || content.text}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">{onRetry && <Button onClick={onRetry}>Try again</Button>}<Link className="button button-secondary" to="/student/login"><ArrowLeft size={16} />Return to sign in</Link></div>
      </div>
    </main>
  );
}
