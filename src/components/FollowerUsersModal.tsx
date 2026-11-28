import UsersModal from "~/components/UsersModal.tsx";
import { getFollowerUsers } from "~/server/functions.ts";

export default function FollowerUsersModal(props: {
  userId: number;
  setModal: (modal: boolean) => void;
}) {
  return (
    <UsersModal
      title="Follower"
      userId={props.userId}
      loadUsers={(userId) => getFollowerUsers({ data: { userId } })}
      setModal={props.setModal}
    />
  );
}
