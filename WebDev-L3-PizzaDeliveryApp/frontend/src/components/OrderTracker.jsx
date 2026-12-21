const STEPS = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

export default function OrderTracker({ status }) {
  const current = STEPS.indexOf(status);
  return (
    <ol className="tracker" aria-label={`Order status: ${status}`}>
      {STEPS.map((s, i) => (
        <li key={s} className={i < current ? 'done' : i === current ? 'current' : ''}>
          <span className="dot" />
          <span>{s}</span>
        </li>
      ))}
    </ol>
  );
}
