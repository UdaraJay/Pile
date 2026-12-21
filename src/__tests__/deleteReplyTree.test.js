import deleteReplyTree from '../renderer/hooks/deleteReplyTree';

const makeDeps = (posts) => ({
  getCurrentPilePath: (relativePath) => relativePath,
  getPost: jest.fn(async (path) => posts[path]),
  deleteFile: jest.fn().mockResolvedValue(undefined),
  removeIndex: jest.fn().mockResolvedValue(undefined),
});

describe('deleteReplyTree', () => {
  it('deletes every reply file in a nested reply thread', async () => {
    const deps = makeDeps({
      '2026/12月/261221-010000.md': {
        data: { replies: ['2026/12月/261221-010100.md'] },
      },
      '2026/12月/261221-010100.md': { data: { replies: [] } },
      '2026/12月/261221-010200.md': { data: { replies: [] } },
    });

    await deleteReplyTree(
      [
        '2026/12月/261221-010000.md',
        '2026/12月/261221-010200.md',
      ],
      deps,
    );

    expect(deps.deleteFile).toHaveBeenCalledTimes(3);
    expect(deps.deleteFile.mock.calls.flat()).toEqual(
      expect.arrayContaining([
        '2026/12月/261221-010000.md',
        '2026/12月/261221-010100.md',
        '2026/12月/261221-010200.md',
      ]),
    );
    expect(deps.removeIndex).toHaveBeenCalledTimes(3);
  });

  it('handles circular reply references without deleting twice', async () => {
    const deps = makeDeps({
      'reply-a.md': { data: { replies: ['reply-b.md'] } },
      'reply-b.md': { data: { replies: ['reply-a.md'] } },
    });

    await deleteReplyTree(['reply-a.md'], deps);

    expect(deps.deleteFile).toHaveBeenCalledTimes(2);
    expect(deps.removeIndex).toHaveBeenCalledTimes(2);
  });
});
