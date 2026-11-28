import UsersModal from "~/components/UsersModal.tsx";
import { getFollowingUsers } from "~/server/functions.ts";

export default function FollowingUsersModal(props: {
  userId: number;
  setModal: (modal: boolean) => void;
}) {
  return (
    <UsersModal
      title="Following"
      userId={props.userId}
      loadUsers={(userId) => getFollowingUsers({ data: { userId } })}
      setModal={props.setModal}
    />
  );
}
