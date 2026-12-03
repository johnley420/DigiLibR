import { ArrowDownToLine, ExternalLink } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { studentService } from '../../services/studentService';

export default function ResearchDocumentPage() {
  const { id } = useParams();
  const documentId = id ?? '';
  const viewUrl = studentService.researchViewUrl(documentId);
  const downloadUrl = studentService.researchDownloadUrl(documentId);

  return <>
    <PageHeader eyebrow="PDF Viewer" title="Research document" description="View the selected active research PDF. Viewing and downloading are recorded in your history." />
    <div className="mb-5 flex flex-wrap gap-3">
      <Link to="/student/research" className="button button-ghost">Back to research selection</Link>
      <a href={viewUrl} target="_blank" rel="noreferrer" className="button button-secondary"><ExternalLink size={16} />Open in new tab</a>
      <a href={downloadUrl} className="button button-primary"><ArrowDownToLine size={16} />Download PDF</a>
    </div>
    <Panel className="overflow-hidden p-0">
      <iframe title="Research PDF viewer" src={viewUrl} className="h-[75vh] w-full border-0" />
    </Panel>
  </>;
}
