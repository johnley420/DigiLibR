import { Plus, Trash2 } from 'lucide-react';
import { FormField } from '../ui/FormField';

export function MemberFields({ members, onChange }: { members: string[]; onChange: (members: string[]) => void }) {
  return <div className="space-y-3">
    <p className="text-sm font-semibold text-ink">Research members</p>
    {members.map((member, index) => <div key={index} className="flex items-end gap-2">
      <div className="min-w-0 flex-1"><FormField label={`Member ${index + 1}`} value={member} onChange={(event) => onChange(members.map((value, i) => i === index ? event.target.value : value))} maxLength={150} required placeholder="Full name" /></div>
      {members.length > 1 && <button type="button" aria-label={`Remove member ${index + 1}`} className="icon-button border border-line" onClick={() => onChange(members.filter((_, i) => i !== index))}><Trash2 size={17} aria-hidden="true" /></button>}
      {index === members.length - 1 && <button type="button" aria-label="Add member" title="Add member" disabled={members.length >= 100} className="button button-secondary size-12 shrink-0 p-0 disabled:opacity-50" onClick={() => onChange([...members, ''])}><Plus size={19} aria-hidden="true" /></button>}
    </div>)}
    <p className="text-xs text-muted">Enter one person per field. Use + to add another member.</p>
  </div>;
}
