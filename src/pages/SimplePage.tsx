import { Alert } from 'antd';

export default function SimplePage({ title, note }: { title: string; note: string }) {
  return (
    <div className="page">
      <h2>{title}</h2>
      <Alert type="info" showIcon message={note} />
    </div>
  );
}
