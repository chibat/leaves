import UsersModal from "~/components/UsersModal.tsx";
import { getLikeUsers } from "~/server/functions.ts";

export function LikeUsersModal(props: {
  postId: number;
  setModal: (modal: boolean) => void;
}) {
  return (
    <UsersModal
      title="Likes"
      userId={props.postId}
      loadUsers={(postId) => getLikeUsers({ data: { postId } })}
      setModal={props.setModal}
    />
  );
}
