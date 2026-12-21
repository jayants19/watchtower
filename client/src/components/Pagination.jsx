export default function Pagination({ pagination, onPageChange, label = 'logs' }) {
  const { page, totalPages, total } = pagination;

  return (
    <div className="pagination">
            <span>{total} {label}</span>
      <div>
        <button className="btn" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Prev
        </button>
        <span className="page-info">Page {page} of {Math.max(totalPages, 1)}</span>
        <button className="btn" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
