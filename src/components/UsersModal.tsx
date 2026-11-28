import { useEffect, useState } from "react";
import type { PublicUser } from "~/common/types.ts";
import Users from "~/components/Users.tsx";

type Props = {
  title: string;
  userId: number;
  loadUsers: (userId: number) => Promise<PublicUser[]>;
  setModal: (open: boolean) => void;
};

export default function UsersModal({ title, userId, loadUsers, setModal }: Props) {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    void loadUsers(userId).then((results) => {
      if (active) setUsers(results);
    }).catch((cause: unknown) => {
      console.error(`Could not load ${title.toLowerCase()} users.`, cause);
      if (active) setError(`Could not load ${title.toLowerCase()} users.`);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadUsers, title, userId]);

  return (
    <div className="d-block modal" tabIndex={-1}>
      <div className="modal-dialog" style={{ boxShadow: "0 0.5rem 1rem rgb(0 0 0 / 15%)" }}>
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">{title}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setModal(false)} />
          </div>
          <div className="modal-body">
            {loading && (
              <div className="d-flex justify-content-center">
                <div className="spinner-border" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            )}
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            <Users users={users} />
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={() => setModal(false)}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
