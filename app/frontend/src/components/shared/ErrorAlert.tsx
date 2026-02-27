interface Props {
  message: string;
}

export default function ErrorAlert({ message }: Props) {
  return (
    <div className="alert alert-danger" role="alert">
      <i className="bi bi-exclamation-triangle me-2" />
      {message}
    </div>
  );
}
