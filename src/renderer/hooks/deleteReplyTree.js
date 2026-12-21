// Delete a post's reply files (and any replies nested beneath them). Replies
// are stored as separate markdown files, so deleting a parent must remove the
// whole reply subtree or it becomes unreachable in the UI.
const deleteReplyTree = async (
  replyPaths,
  { getCurrentPilePath, getPost, deleteFile, removeIndex },
  visited = new Set(),
) => {
  if (!Array.isArray(replyPaths)) return;

  for (const replyPath of replyPaths) {
    if (!replyPath || visited.has(replyPath)) continue;
    visited.add(replyPath);

    const fullReplyPath = getCurrentPilePath(replyPath);
    const reply = await getPost(fullReplyPath);

    if (Array.isArray(reply?.data?.replies) && reply.data.replies.length) {
      await deleteReplyTree(
        reply.data.replies,
        { getCurrentPilePath, getPost, deleteFile, removeIndex },
        visited,
      );
    }

    try {
      await deleteFile(fullReplyPath);
    } catch (error) {
      console.error(`Error deleting reply: ${fullReplyPath}`, error);
    }

    await removeIndex(replyPath);
  }
};

export default deleteReplyTree;
