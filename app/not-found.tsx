import Link from 'next/link';
export default function NotFound(){return <section className="section container narrow empty-state"><div className="empty-icon">🥤</div><h1>الصفحة مش موجودة</h1><p>ممكن تكون اتنقلت أو الرابط مش صحيح.</p><Link href="/" className="btn btn-primary">العودة للرئيسية</Link></section>}
